import {strict as assert} from "node:assert";
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {makeTestDatabase,accessMigration,adminMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase();
let count=0;async function check(name,fn){await fn();console.log("PASS "+(++count)+": "+name)}
const founder=randomUUID(),customer=randomUUID(),support=randomUUID(),unconfirmed=randomUUID(),other=randomUUID();
const as=(id,fn,aal="aal1")=>asRole(db,"authenticated",id,fn,aal);
const adm=fn=>as(founder,fn,"aal2");
const call=(tx,fn,args=[])=>tx.query("select public."+fn+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as result",args).then(r=>r.rows[0].result);
const list=(tx,section,query="",page=0,anchor=null)=>call(tx,"sitovela_admin_read",[section,query,page,anchor]);
const err=(p,code)=>assert.rejects(p,e=>e.code===code);
const plan=(tx,id,expected,next)=>call(tx,"sitovela_admin_change_plan",[id,expected,next,"Preview test assignment"]);
const lead=(tx,id,expected,next)=>call(tx,"sitovela_admin_change_lead",[id,expected,next,"Test follow-up recorded"]);
try{
 for(const [id,email,confirmed] of [[founder,"founder@example.com",true],[customer,"customer@example.com",true],[support,"support@example.com",true],[unconfirmed,"unconfirmed@example.com",false],[other,"other@example.com",true]])await addTestUser(db,id,email,confirmed);
 const w=await as(customer,tx=>call(tx,"sitovela_create_workspace",["Customer Studio"]));
 const site=await as(customer,tx=>call(tx,"sitovela_create_website",[w,randomUUID(),"Customer Draft","it"]));
 await db.exec(await accessMigration());await db.exec(await adminMigration());
 const ref=randomUUID();
 await db.query("insert into public.sitovela_lead_requests(request_id,reference,fingerprint,email_key,kind,locale,name,email,message) values ($1,$2,$3,$4,'quote','it','Test Lead','lead@example.com','Fictional test enquiry')",[randomUUID(),ref,"a".repeat(64),"b".repeat(64)]);
 await check("migration is additive and no founder is automatically assigned",async()=>{assert.equal((await db.query("select count(*)::int as n from sitovela_private.platform_roles")).rows[0].n,0);assert.equal(await adm(tx=>call(tx,"sitovela_admin_gate")),"denied");await err(adm(tx=>list(tx,"overview")),"42501")});
 await check("bootstrap exact confirmed identity, wrong email and unconfirmed rejected",async()=>{
  const script=await readFile(new URL("../../supabase/bootstrap-admin-v0.12.sql",import.meta.url),"utf8");
  const boot=(id,email)=>script.replace("REPLACE_WITH_EXACT_AUTH_USER_UUID",id).replace("REPLACE_WITH_EXACT_CONFIRMED_EMAIL",email);
  // Execute inner DO without transaction wrapper so the fixture can recover cleanly after rejection.
  const body=s=>s.slice(s.indexOf("do $$"),s.lastIndexOf("commit;"));
  await err(db.exec(body(boot(founder,"wrong@example.com"))),"P0001");await err(db.exec(body(boot(unconfirmed,"unconfirmed@example.com"))),"P0001");
  await db.exec(boot(founder,"founder@example.com"));await db.exec(boot(founder,"founder@example.com"));
  await err(db.exec(body(boot(other,"other@example.com"))),"P0001");
  assert.equal((await db.query("select user_id from sitovela_private.platform_roles")).rows[0].user_id,founder)
 });
 await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'support'),($2,'super_admin')",[support,unconfirmed]);
 await check("anonymous, customer, support and unconfirmed callers fail closed; founder AAL1 gets step-up only",async()=>{
  await err(asRole(db,"anon",null,tx=>list(tx,"overview")),"42501");
  await err(asRole(db,"service_role",null,tx=>list(tx,"overview")),"42501");
  assert.equal(await as(founder,tx=>call(tx,"sitovela_admin_gate")),"step_up");
  for(const id of [customer,support,unconfirmed]){assert.equal(await as(id,tx=>call(tx,"sitovela_admin_gate"),"aal2"),"denied");await err(as(id,tx=>list(tx,"customers"),"aal2"),"42501");await err(as(id,tx=>plan(tx,w,"essential","business"),"aal2"),"42501");await err(as(id,tx=>lead(tx,ref,"new","closed"),"aal2"),"42501")}
  await err(as(founder,tx=>list(tx,"overview")),"42501")
 });
 await check("founder reads explicit overview, customer, workspace, site and lead projections",async()=>{
  assert.equal(await adm(tx=>call(tx,"sitovela_admin_gate")),"allowed");
  const s=(await adm(tx=>list(tx,"overview"))).summary;assert.equal(s.customers,5);assert.equal(s.verified_customers,4);assert.equal(s.workspaces,1);assert.equal(s.websites,1);assert.equal(s.leads,1);assert.equal(s.essential,1);
  assert.equal((await adm(tx=>list(tx,"customers","customer@example"))).rows[0].id,customer);
  assert.equal((await adm(tx=>list(tx,"workspaces","customer studio"))).rows[0].id,w);
  assert.equal((await adm(tx=>list(tx,"websites"))).rows[0].id,site);
  const r=(await adm(tx=>list(tx,"leads"))).rows[0];assert.equal(r.reference,ref);assert.equal(r.message,"Fictional test enquiry");
  assert(!("fingerprint" in r));assert(!("email_key" in r));assert(!("estimate" in r));
 });
 await check("literal search and pagination bounds; no SQL injection",async()=>{
  assert.equal((await adm(tx=>list(tx,"customers","%"))).rows.length,0);
  assert.equal((await adm(tx=>list(tx,"customers","' or 1=1 --"))).rows.length,0);
  await err(adm(tx=>list(tx,"unknown")),"22023");await err(adm(tx=>list(tx,"customers","x".repeat(121))),"22023");await err(adm(tx=>list(tx,"customers","",401)),"22023");
  for(let i=0;i<27;i++)await addTestUser(db,randomUUID(),"page"+i+"@example.com",true);
  const a=await adm(tx=>list(tx,"customers","page",0));const b=await adm(tx=>list(tx,"customers","page",1));assert.equal(a.rows.length,25);assert.equal(a.more,true);assert.equal(b.rows.length,2);assert.equal(b.more,false);assert.equal(new Set([...a.rows,...b.rows].map(r=>r.id)).size,27)
 });
 await check("preview plan mutation audited; stale state and direct tenant mutations refused",async()=>{
  assert.equal(await adm(tx=>plan(tx,w,"essential","professional")),w);
  await err(adm(tx=>plan(tx,w,"essential","business")),"40001");
  await err(as(customer,tx=>tx.query("update public.sitovela_workspaces set plan_id='business' where id=$1",[w])),"42501");
  assert.equal((await as(customer,tx=>call(tx,"sitovela_access_snapshot"))).workspaces[0].plan_id,"professional");
  const audit=(await adm(tx=>list(tx,"audit","plan_changed"))).rows;assert.equal(audit.length,1);assert.equal(audit[0].actor_id,founder);assert.equal(audit[0].target_id,w);assert.equal(audit[0].before_state,"essential");assert.equal(audit[0].after_state,"professional")
 });
 await check("downgrade still respects reserved seats; failed mutations leave no audit mutation record",async()=>{
  await as(customer,tx=>call(tx,"sitovela_invite_member",[w,"other@example.com","content_editor","c".repeat(64)]),"aal2");
  await err(adm(tx=>plan(tx,w,"professional","essential")),"23514");
  assert.equal((await adm(tx=>list(tx,"audit","plan_changed"))).rows.length,1);
 });
 await check("lead follow-up only, audited mutation and conflict checks",async()=>{
  assert.equal(await adm(tx=>lead(tx,ref,"new","contacted")),ref);
  await err(adm(tx=>lead(tx,ref,"new","closed")),"40001");
  assert.equal((await adm(tx=>list(tx,"leads"))).rows[0].status,"contacted");
  assert.equal((await adm(tx=>list(tx,"audit","lead_status_changed"))).rows[0].target_id,ref);
  await err(adm(tx=>call(tx,"sitovela_admin_change_lead",[ref,"contacted","closed","bad"])),"22023")
 });
 await check("audit reads recorded without query term; fixed anchor avoids self-generated pagination shifts",async()=>{
  for(let i=0;i<26;i++)await adm(tx=>list(tx,"customers","sensitive-search-marker"));
  const first=await adm(tx=>list(tx,"audit","read"));const second=await adm(tx=>list(tx,"audit","read",1,first.anchor));assert(first.more);assert(second.rows.length);assert.equal(new Set([...first.rows,...second.rows].map(r=>r.id)).size,first.rows.length+second.rows.length);
  assert(!JSON.stringify(first).includes("sensitive-search-marker"));
  await err(adm(tx=>tx.query("select * from sitovela_private.admin_audit")),"42501");
  await err(asRole(db,"service_role",null,tx=>tx.query("delete from sitovela_private.admin_audit")),"42501");
 });
 await check("admin role does not grant ordinary tenant RLS access; removed role takes effect",async()=>{
  assert.equal((await adm(tx=>tx.query("select * from public.sitovela_workspaces where id=$1",[w]))).rows.length,0);
  await db.query("delete from sitovela_private.platform_roles where user_id=$1",[founder]);
  await err(adm(tx=>list(tx,"overview")),"42501");await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'super_admin')",[founder])
 });
 await check("migration rerun preserves audit and verifier confirms private grants",async()=>{
  const before=(await db.query("select count(*)::int as n from sitovela_private.admin_audit")).rows[0].n;await db.exec(await adminMigration());
  assert.equal((await db.query("select count(*)::int as n from sitovela_private.admin_audit")).rows[0].n,before);
  const [a,b,c]=await db.exec(await readFile(new URL("../../supabase/verify-v0.12.sql",import.meta.url),"utf8"));
  assert.deepEqual(a.rows,[{rls_enabled:true,authenticated_access:false,anon_access:false,service_access:false,policies:0}]);assert.equal(b.rows.length,4);assert(b.rows.every(r=>r.prosecdef&&r.authenticated_execute&&!r.anon_execute&&!r.service_execute));assert.equal(c.rows[0].helper_access,false);assert.equal(c.rows[0].schema_access,false);assert.equal(c.rows[0].tenant_policies,2)
 });
 await check("optional lead schema absent: console returns unavailable, no fabricated count",async()=>{
  await db.exec("drop table public.sitovela_lead_requests cascade");
  assert.equal((await adm(tx=>list(tx,"overview"))).summary.leads,null);
  const r=await adm(tx=>list(tx,"leads"));assert.equal(r.available,false);assert.deepEqual(r.rows,[]);
  await err(adm(tx=>lead(tx,ref,"new","closed")),"55000")
 });
 console.log(count+" V0.12 administration checks passed");
}finally{await db.close()}
