import {strict as assert} from "node:assert";
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {makeTestDatabase,tenantMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase(),a=randomUUID(),b=randomUUID(),unconfirmed=randomUUID();
const asA=fn=>asRole(db,"authenticated",a,fn),asB=fn=>asRole(db,"authenticated",b,fn),asAnon=fn=>asRole(db,"anon",null,fn);
const work=(tx,name)=>tx.query("select public.sitovela_create_workspace($1) as id",[name]).then(r=>r.rows[0].id);
const site=(tx,w,id,name,language="it")=>tx.query("select public.sitovela_create_website($1,$2,$3,$4) as id",[w,id,name,language]).then(r=>r.rows[0].id);
let count=0;async function check(name,fn){await fn();console.log(`PASS ${++count}: ${name}`)}
const expectError=(promise,code)=>assert.rejects(promise,e=>Array.isArray(code)?code.includes(e.code):e.code===code);
try{
 await addTestUser(db,a,"tenant-a@example.com",true);await addTestUser(db,b,"tenant-b@example.com",true);await addTestUser(db,unconfirmed,"unconfirmed@example.com");
 let wa,wb,sa,sb;const request=randomUUID();
 await check("anonymous cannot read either table or execute creation RPCs",async()=>{
  for(const name of ["sitovela_workspaces","sitovela_websites"])await expectError(asAnon(tx=>tx.query(`select * from public.${name}`)),"42501");
  await expectError(asAnon(tx=>work(tx,"Anonymous")),"42501");await expectError(asAnon(tx=>site(tx,randomUUID(),randomUUID(),"Anonymous")),"42501");
 });
 await check("missing and unconfirmed identity cannot provision a tenant",async()=>{
  for(const user of [null,unconfirmed,randomUUID()])await expectError(asRole(db,"authenticated",user,tx=>work(tx,"Unauthorized")),"42501");
 });
 await check("two owners get separate workspaces; repeated workspace creation is idempotent",async()=>{
  wa=await asA(tx=>work(tx,"A Studio"));wb=await asB(tx=>work(tx,"B Studio"));assert.notEqual(wa,wb);assert.equal(await asA(tx=>work(tx,"Different name")),wa);assert.equal((await asA(tx=>tx.query("select name from public.sitovela_workspaces"))).rows[0].name,"A Studio");
 });
 await check("RLS hides foreign workspace even with explicit known ID",async()=>{
  assert.deepEqual((await asA(tx=>tx.query("select id from public.sitovela_workspaces"))).rows,[{id:wa}]);assert.equal((await asA(tx=>tx.query("select id from public.sitovela_workspaces where id=$1",[wb]))).rows.length,0);assert.deepEqual((await asB(tx=>tx.query("select id from public.sitovela_workspaces"))).rows,[{id:wb}]);
 });
 await check("private drafts are created with default draft state and same request per tenant is isolated",async()=>{
  sa=await asA(tx=>site(tx,wa,request,"A Website"));sb=await asB(tx=>site(tx,wb,request,"B Website","en"));assert.notEqual(sa,sb);
  assert.deepEqual((await asA(tx=>tx.query("select id,state,default_locale from public.sitovela_websites"))).rows,[{id:sa,state:"draft",default_locale:"it"}]);assert.deepEqual((await asB(tx=>tx.query("select id,state,default_locale from public.sitovela_websites"))).rows,[{id:sb,state:"draft",default_locale:"en"}]);
 });
 await check("foreign explicit website and workspace IDs cannot be read or written",async()=>{
  assert.equal((await asA(tx=>tx.query("select id from public.sitovela_websites where id=$1 or workspace_id=$2",[sb,wb]))).rows.length,0);
  for(const foreign of [wa,randomUUID()])await expectError(asB(tx=>site(tx,foreign,randomUUID(),"Intrusion")),"42501");
 });
 await check("no direct insert, update, delete, truncate or ownership transfer",async()=>{
  for(const q of ["insert into public.sitovela_workspaces(owner_user_id,name) values ($1,'x')","update public.sitovela_workspaces set owner_user_id=$1","update public.sitovela_workspaces set name='x' where id=$1","delete from public.sitovela_workspaces where id=$1","insert into public.sitovela_websites(workspace_id,request_id,name,default_locale) values ($1,gen_random_uuid(),'x','en')","update public.sitovela_websites set workspace_id=$1","update public.sitovela_websites set state='published' where id=$1","delete from public.sitovela_websites where id=$1"])await expectError(asA(tx=>tx.query(q,[b])),"42501");
  for(const name of ["sitovela_workspaces","sitovela_websites"])await expectError(asA(tx=>tx.exec(`truncate public.${name}`)),"42501");
 });
 await check("request retries are idempotent and changed payload conflicts",async()=>{
  assert.equal(await asA(tx=>site(tx,wa,request,"A Website")),sa);await expectError(asA(tx=>site(tx,wa,request,"Changed")),"22023");
 });
 await check("validation rejects invalid names, locales and unconfirmed writes",async()=>{
  for(const name of ["","   ","x".repeat(121),"invalid\nname"])await expectError(asA(tx=>work(tx,name)),"22023");
  await expectError(asA(tx=>site(tx,wa,randomUUID(),"Draft","fr")),"22023");await expectError(asA(tx=>site(tx,wa,randomUUID(),"")),"22023");await expectError(asRole(db,"authenticated",unconfirmed,tx=>site(tx,wa,randomUUID(),"Invalid")),"42501");
 });
 await check("temporary cap is enforced; after cap a replay still succeeds; another owner unaffected",async()=>{
  await asA(tx=>site(tx,wa,randomUUID(),"Two"));await asA(tx=>site(tx,wa,randomUUID(),"Three"));await expectError(asA(tx=>site(tx,wa,randomUUID(),"Four")),"23514");assert.equal(await asA(tx=>site(tx,wa,request,"A Website")),sa);assert.equal((await asB(tx=>tx.query("select id from public.sitovela_websites"))).rows.length,1);
 });
 await check("owner, website and identity references cannot silently cascade away",async()=>{
  await expectError(db.query("delete from auth.users where id=$1",[a]),["23001","23503"]);await expectError(db.query("delete from public.sitovela_workspaces where id=$1",[wa]),["23001","23503"]);
  await expectError(db.query("insert into public.sitovela_websites(workspace_id,request_id,name,default_locale,state) values ($1,$2,'x','it','published')",[wa,randomUUID()]),"23514");
 });
 await check("migration rerun preserves rows, policies, privileges and independent lead schema",async()=>{
  await db.exec(await tenantMigration());assert.equal((await asA(tx=>tx.query("select id from public.sitovela_websites"))).rows.length,3);assert.equal((await asB(tx=>tx.query("select id from public.sitovela_websites"))).rows.length,1);
  await expectError(asA(tx=>tx.query("select * from public.sitovela_lead_requests")),"42501");const grants=await db.query("select has_table_privilege('service_role','public.sitovela_lead_requests','INSERT') as lead,has_table_privilege('service_role','public.sitovela_workspaces','SELECT') as tenants");assert.deepEqual(grants.rows,[{lead:true,tenants:false}]);
 });
 await check("read-only verification query confirms the expected security catalogue",async()=>{
  const checks=await db.exec(await readFile(new URL("../../supabase/verify-v0.10.sql",import.meta.url),"utf8"));const [tables,policies,functions,constraints]=checks;assert.equal(tables.rows.length,2);assert(tables.rows.every(r=>r.rls_enabled&&r.authenticated_can_read&&!r.authenticated_can_write&&!r.anon_has_access));assert.equal(policies.rows.length,2);assert(policies.rows.every(r=>r.cmd==="SELECT"));assert.equal(functions.rows.length,2);assert(functions.rows.every(r=>r.definer&&r.authenticated_can_execute&&!r.anon_can_execute&&!r.service_role_can_execute));assert(constraints.rows.length>=10);
 });
 console.log(`${count} SQL security checks passed`);
}finally{await db.close()}
