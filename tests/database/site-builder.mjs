import {strict as assert} from "node:assert";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {makeTestDatabase,accessMigration,adminMigration,builderMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase();
let count=0;async function check(n,fn){await fn();console.log("PASS "+(++count)+": "+n)}
const owner=randomUUID(),editor=randomUUID(),outsider=randomUUID(),admin=randomUUID();
const as=(id,fn,aal="aal1")=>asRole(db,"authenticated",id,fn,aal),own=fn=>as(owner,fn,"aal2"),anon=fn=>asRole(db,"anon",null,fn),service=fn=>asRole(db,"service_role",null,fn);
const call=(tx,fn,args=[])=>tx.query("select public."+fn+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as result",args).then(r=>r.rows[0].result);
const err=(p,c)=>assert.rejects(p,e=>e.code===c);
const block=(kind="hero",title="Original headline")=>({id:randomUUID(),kind,title,body:"Plain text",media:null,alt:"",action_label:"",action_href:"",items:[],layout:"auto"});
const page=(locale="it",slug="home",title="Home")=>({id:randomUUID(),slug,locale,title,description:"",nav:true,blocks:[block()]});
const doc=()=>({schema:1,template:"studio",default_locale:"it",brand:{name:"Test Studio",tagline:"",logo:null,accent:"#905a3e",palette:"warm",font:"serif",radius:"soft"},pages:[page()]});
const copy=v=>JSON.parse(JSON.stringify(v));
let s,w,s2,otherSite,d=doc(),rev=0,published,mediaId;
const save=(tx,site,expected,value)=>call(tx,"sitovela_builder_save",[site,expected,value]);
const read=(tx,site=s)=>call(tx,"sitovela_builder_read",[site]);
const pub=(tx,site,action,expected,expectedVersion,source=null,req=randomUUID())=>call(tx,"sitovela_builder_publish",[site,action,expected,expectedVersion,source,req]);
const publicRead=site=>anon(tx=>call(tx,"sitovela_site_public",[site]));
try{
 for(const [id,email] of [[owner,"owner@example.com"],[editor,"editor@example.com"],[outsider,"outsider@example.com"],[admin,"business-admin@example.com"]])await addTestUser(db,id,email,true);
 w=await as(owner,tx=>call(tx,"sitovela_create_workspace",["Test Studio"]));s=await as(owner,tx=>call(tx,"sitovela_create_website",[w,randomUUID(),"Test Site","it"]));s2=await as(owner,tx=>call(tx,"sitovela_create_website",[w,randomUUID(),"Second Site","it"]));
 const ow=await as(outsider,tx=>call(tx,"sitovela_create_workspace",["Other"]));otherSite=await as(outsider,tx=>call(tx,"sitovela_create_website",[ow,randomUUID(),"Other Site","it"]));
 await db.exec(await accessMigration());await db.exec(await adminMigration());await db.exec(await builderMigration());
 await check("old projects preserved; draft unavailable publicly and no foreign cross-tenant read",async()=>{
  const snap=await as(owner,tx=>read(tx));assert.equal(snap.revision,0);assert.equal(snap.document,null);assert.equal(snap.plan,"essential");assert.equal(await publicRead(s),null);
  await err(as(outsider,tx=>read(tx)),"42501");await err(as(owner,tx=>read(tx,otherSite)),"42501");await err(as(outsider,tx=>save(tx,s,0,d)),"42501");await err(anon(tx=>read(tx)),"42501");
 });
 await check("structured save works, revision conflicts protect concurrent drafts",async()=>{rev=await as(owner,tx=>save(tx,s,0,d));assert.equal(rev,1);assert.deepEqual((await as(owner,tx=>read(tx))).document,d);await err(as(owner,tx=>save(tx,s,0,d)),"40001")});
 await check("invalid schema, HTML/script links, duplicate slugs, missing home and unsafe color rejected",async()=>{
  for(const mut of [x=>x.foo=1,x=>x.schema=2,x=>x.brand.accent="url(javascript:bad)",x=>x.pages[0].blocks[0].action_href="javascript:alert(1)",x=>x.pages.push(copy(x.pages[0])),x=>x.pages[0].slug="about",x=>x.pages[0].blocks[0].kind="script"]){const bad=copy(d);mut(bad);await err(as(owner,tx=>save(tx,s,rev,bad)),"22023")}
 });
 await check("page and language quotas enforced by DB not UI",async()=>{
  const tooMany=copy(d);for(let n=0;n<5;n++)tooMany.pages.push(page("it","page-"+n));await err(as(owner,tx=>save(tx,s,rev,tooMany)),"23514");
  const extra=copy(d);extra.pages.push(page("en"));await err(as(owner,tx=>save(tx,s,rev,extra)),"23514")
 });
 await check("media private bucket blocks direct user inserts even with permissive generic policy",async()=>{
  await err(as(owner,tx=>tx.query("insert into storage.objects(bucket_id,name) values('sitovela-site-media','bad')")),"42501");
  const bucket=(await db.query("select public,file_size_limit,allowed_mime_types from storage.buckets where id='sitovela-site-media'")).rows[0];assert.equal(bucket.public,false);assert.equal(bucket.file_size_limit,4000000);assert.deepEqual(bucket.allowed_mime_types,["image/webp"]);
 });
 await check("media reserve tenant scope, pending cannot attach, service finalize only",async()=>{
  const sha="a".repeat(64),args=[s,"Photo",100,120,100,sha];
  await err(as(outsider,tx=>call(tx,"sitovela_media_reserve",args)),"42501");
  const r=await as(owner,tx=>call(tx,"sitovela_media_reserve",args));mediaId=r.id;assert.equal(r.path,w+"/"+s+"/"+mediaId+".webp");
  await err(as(owner,tx=>call(tx,"sitovela_media_finalize",[mediaId,sha,"ready"])),"42501");
  const pending=copy(d);pending.pages[0].blocks[0].media=mediaId;pending.pages[0].blocks[0].alt="Actual image description";await err(as(owner,tx=>save(tx,s,rev,pending)),"23514");
  assert.equal(await service(tx=>call(tx,"sitovela_media_finalize",[mediaId,sha,"ready"])),mediaId);
  assert.equal(await anon(tx=>call(tx,"sitovela_media_resolve",[s,mediaId,true])),null);
  assert.equal(await as(outsider,tx=>call(tx,"sitovela_media_resolve",[s,mediaId,false])),null);
  assert.equal((await as(owner,tx=>call(tx,"sitovela_media_resolve",[s,mediaId,false]))).sha256,sha);
  await err(as(owner,tx=>save(tx,s2,0,pending)),"23514");
  d=pending;rev=await as(owner,tx=>save(tx,s,rev,d));
 });
 await check("publishing requires AAL2 and valid links; editor cannot publish",async()=>{
  await err(as(owner,tx=>pub(tx,s,"publish",rev,null)),"42501");
  const bad=copy(d);bad.pages[0].blocks[0].action_label="Go";bad.pages[0].blocks[0].action_href="page:missing";let r=await as(owner,tx=>save(tx,s,rev,bad));await err(own(tx=>pub(tx,s,"publish",r,null)),"22023");rev=await as(owner,tx=>save(tx,s,r,d));
  await db.query("update public.sitovela_workspaces set plan_id='professional' where id=$1",[w]);
  await own(tx=>call(tx,"sitovela_invite_member",[w,"editor@example.com","content_editor","b".repeat(64)]));await as(editor,tx=>call(tx,"sitovela_accept_invitation",["b".repeat(64)]));
  await own(tx=>call(tx,"sitovela_invite_member",[w,"business-admin@example.com","business_admin","c".repeat(64)]));await as(admin,tx=>call(tx,"sitovela_accept_invitation",["c".repeat(64)]));
  await err(as(editor,tx=>pub(tx,s,"publish",rev,null),"aal2"),"42501");await err(as(admin,tx=>save(tx,s,rev,d)),"42501");
  rev=await as(editor,tx=>save(tx,s,rev,d));
 });
 await check("snapshot publication is idempotent and only current approved content exposed",async()=>{
  const req=randomUUID(),result=await own(tx=>pub(tx,s,"publish",rev,null,null,req));published=result.version;
  assert.equal((await own(tx=>pub(tx,s,"publish",rev,null,null,req))).version,published);assert.deepEqual(await publicRead(s),d);
  assert.equal((await anon(tx=>call(tx,"sitovela_media_resolve",[s,mediaId,true]))).bytes,100);
  await err(own(tx=>pub(tx,s,"publish",rev,null)),"40001");
  const v=copy(d);v.pages[0].blocks[0].title="Unsaved to live";rev=await as(owner,tx=>save(tx,s,rev,v));assert.equal((await publicRead(s)).pages[0].blocks[0].title,"Original headline");d=v
 });
 await check("one active site per plan; rollback copies historic snapshot, leaves working draft intact",async()=>{
  await as(owner,tx=>save(tx,s2,0,doc()));await err(own(tx=>pub(tx,s2,"publish",1,null)),"23514");
  const changed=await own(tx=>pub(tx,s,"publish",rev,published));assert.equal((await publicRead(s)).pages[0].blocks[0].title,"Unsaved to live");
  const restored=await own(tx=>pub(tx,s,"rollback",rev,changed.version,published));assert.notEqual(restored.version,published);assert.equal((await publicRead(s)).pages[0].blocks[0].title,"Original headline");assert.equal((await as(owner,tx=>read(tx))).document.pages[0].blocks[0].title,"Unsaved to live");published=restored.version;
 });
 await check("published and historical media protected; remove unused asset with server finalization",async()=>{
  await err(as(owner,tx=>call(tx,"sitovela_media_remove",[s,mediaId])),"23514");
  const sha="d".repeat(64),r=await as(owner,tx=>call(tx,"sitovela_media_reserve",[s,"Unused",200,80,80,sha]));await service(tx=>call(tx,"sitovela_media_finalize",[r.id,sha,"ready"]));
  assert.equal((await as(owner,tx=>call(tx,"sitovela_media_remove",[s,r.id]))).id,r.id);
  assert.equal(await as(owner,tx=>call(tx,"sitovela_media_resolve",[s,r.id,false])),null);
  await service(tx=>call(tx,"sitovela_media_finalize",[r.id,sha,"removed"]));
  assert.equal((await as(owner,tx=>read(tx))).media.length,1);
 });
 await check("unpublish revokes public document and image visibility without deleting history",async()=>{
  await own(tx=>pub(tx,s,"unpublish",rev,published));assert.equal(await publicRead(s),null);assert.equal(await anon(tx=>call(tx,"sitovela_media_resolve",[s,mediaId,true])),null);assert.equal((await as(owner,tx=>read(tx))).versions.length,3);
  assert.equal((await own(tx=>pub(tx,s2,"publish",1,null))).action,"publish")
 });
 await check("site quota downgrade guards drafts and prior live plan; role removal revokes access",async()=>{
  const v=copy(d);v.pages.push(page("en"));rev=await as(owner,tx=>save(tx,s,rev,v));
  await own(tx=>call(tx,"sitovela_manage_member",[w,editor,"remove"]));await own(tx=>call(tx,"sitovela_manage_member",[w,admin,"remove"]));
  await err(db.query("update public.sitovela_workspaces set plan_id='essential' where id=$1",[w]),"23514");await err(as(editor,tx=>read(tx)),"42501");
 });
 await check("private tables cannot be read or changed by ordinary Auth/service role; rerun preserves documents",async()=>{
  for(const table of ["site_documents","site_media","site_versions","site_publications","site_publish_events"]){await err(as(owner,tx=>tx.query("select * from sitovela_private."+table)),"42501");await err(service(tx=>tx.query("delete from sitovela_private."+table)),"42501")}
  await db.exec(await builderMigration());assert.equal((await as(owner,tx=>read(tx))).revision,rev);assert.equal((await as(owner,tx=>read(tx))).versions.length,3)
 });
 await check("V0.22 read-only verifier confirms all private grants, storage guard and scoped RPCs",async()=>{
 const [tables,rpcs,bucket,policy,guards]=await db.exec(await readFile(new URL("../../supabase/verify-v0.22.sql",import.meta.url),"utf8"));
 assert.equal(tables.rows.length,6);assert(tables.rows.every(r=>r.rls_enabled&&!r.authenticated_access&&!r.anon_access&&!r.service_access&&r.policies===0));
 assert.equal(rpcs.rows.length,12);for(const r of rpcs.rows){assert(r.prosecdef);if(r.proname==="sitovela_media_finalize"){assert(r.service_execute&&!r.authenticated_execute&&!r.anon_execute)}else if(["sitovela_site_public","sitovela_media_resolve"].includes(r.proname)){assert(r.authenticated_execute&&r.anon_execute&&!r.service_execute)}else{assert(r.authenticated_execute&&!r.anon_execute&&!r.service_execute)}}
 assert.equal(bucket.rows.length,1);assert.equal(bucket.rows[0].public,false);assert.equal(policy.rows[0].permissive,"RESTRICTIVE");assert(guards.rows[0].team_guard&&guards.rows[0].site_guard&&guards.rows[0].one_live_site);assert.equal(guards.rows[0].private_schema_access,false);assert.equal(guards.rows[0].tenant_policies,2)
 });
 console.log(count+" V0.13–V0.22 builder checks passed");
}finally{await db.close()}
