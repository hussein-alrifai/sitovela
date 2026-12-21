import {strict as assert} from "node:assert";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {makeTestDatabase,accessMigration,adminMigration,builderMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase();
const migration=name=>readFile(new URL("../../supabase/migrations/"+name,import.meta.url),"utf8");
const catalogue=JSON.parse(await readFile(new URL("../../src/config/qa-cases.json",import.meta.url),"utf8"));
const owner=randomUUID(),founder=randomUUID(),unconfirmed=randomUUID(),build="a".repeat(64),nextBuild="b".repeat(64);
const as=(id,fn,aal="aal1")=>asRole(db,"authenticated",id,fn,aal),admin=fn=>as(founder,fn,"aal2"),anon=fn=>asRole(db,"anon",null,fn),service=fn=>asRole(db,"service_role",null,fn);
const call=(tx,fn,args=[])=>tx.query("select public."+fn+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as result",args).then(r=>r.rows[0].result);
const err=(p,c)=>assert.rejects(p,e=>e.code===c);
const read=(b=build)=>admin(tx=>call(tx,"sitovela_qa_read",[b]));
const write=(id,c,s,o,e,x=null,b=build)=>admin(tx=>call(tx,"sitovela_qa_record",[b,id,c,s,o,e,x]));
let n=0,w,attempt,second;
const check=async(title,test)=>{await test();console.log("PASS "+(++n)+": "+title)};
try{
 for(const [id,email,confirmed] of [[owner,"owner@example.com",true],[founder,"founder@example.com",true],[unconfirmed,"unconfirmed@example.com",false]])await addTestUser(db,id,email,confirmed);
 await db.exec(await accessMigration());await db.exec(await adminMigration());await db.exec(await builderMigration());await db.exec(await migration("20261221_023_033_business_operations.sql"));await db.exec(await migration("20261221_034_044_commerce_growth.sql"));await db.exec(await migration("20261221_045_052_release_candidate.sql"));
 w=await as(owner,tx=>call(tx,"sitovela_create_workspace",["Preserved test workspace"]));
 await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'super_admin')",[founder]);
 await db.exec(await migration("20261221_053_060_validation.sql"));
 await check("Additive upgrade retains workspace; catalogue exactly matches 41 UI cases",async()=>{
  assert.equal((await db.query("select name from public.sitovela_workspaces where id=$1",[w])).rows[0].name,"Preserved test workspace");
  const cases=(await db.query("select id,category from sitovela_private.qa_cases order by position")).rows;
  assert.deepEqual(cases,catalogue.map(x=>({id:x.id,category:x.group})));
  const r=await read();assert.equal(r.case_count,41);assert.equal(r.external_checks,0);assert.deepEqual(r.latest,[]);assert(Object.values(r.guards).every(Boolean));
 });
 await check("Founder and MFA required; anonymous, service, normal user, AAL1 denied",async()=>{
  for(const action of [anon(tx=>call(tx,"sitovela_qa_read",[build])),service(tx=>call(tx,"sitovela_qa_read",[build])),as(owner,tx=>call(tx,"sitovela_qa_read",[build]),"aal2"),as(founder,tx=>call(tx,"sitovela_qa_read",[build]))])await err(action,"42501");
  await err(as(owner,tx=>call(tx,"sitovela_qa_record",[build,randomUUID(),"DEP01","hosted","pass","Fake evidence",null]),"aal2"),"42501");
  await err(as(founder,tx=>call(tx,"sitovela_qa_record",[build,randomUUID(),"DEP01","hosted","pass","Fake evidence",null])),"42501");
 });
 await check("No direct table reads or mutation by app roles, including founder and service",async()=>{
  for(const role of ["anon","authenticated","service_role"]){
   await err(asRole(db,role,role==="authenticated"?founder:null,tx=>tx.query("select * from sitovela_private.qa_attempts"),"aal2"),"42501");
   await err(asRole(db,role,role==="authenticated"?founder:null,tx=>tx.query("delete from sitovela_private.qa_cases"),"aal2"),"42501");
  }
 });
 await check("Strict case, scope, outcome, build and evidence checks; local fallback cannot record hosted",async()=>{
  for(const v of [["BOGUS","local","pass","Test note",build],["DEP01","remote","pass","Test note",build],["DEP01","local","approved","Test note",build],["DEP01","local","pass"," ",build],["DEP01","local","pass","Test note","arbitrary"],["DEP01","hosted","pass","Test note","local-0.60"],["DEP01","local","pass",null,build]])await err(write(randomUUID(),v[0],v[1],v[2],v[3],null,v[4]),"22023");
 });
 await check("Append result, exact replay idempotent and changed replay conflicts",async()=>{
  attempt=randomUUID();assert.equal(await write(attempt,"DEP01","hosted","pass","Fictional browser run"),attempt);
  assert.equal(await write(attempt,"DEP01","hosted","pass","Fictional browser run"),attempt);
  await err(write(attempt,"DEP01","hosted","fail","Different result"),"40001");
  const r=await read();assert.equal(r.history.length,1);assert.equal(r.latest[0].outcome,"pass");assert.equal(r.latest[0].reviewer,founder);
 });
 await check("Retest requires expected latest; failure supersedes pass and both attempts remain",async()=>{
  await err(write(randomUUID(),"DEP01","hosted","fail","Stale attempt"),"40001");
  second=randomUUID();assert.equal(await write(second,"DEP01","hosted","fail","Observed fictional failure",attempt),second);
  const r=await read();assert.equal(r.latest[0].id,second);assert.equal(r.latest[0].outcome,"fail");assert.equal(r.history.length,2);
  assert.equal(await write(second,"DEP01","hosted","fail","Observed fictional failure",attempt),second);
 });
 await check("Local and hosted independent; new deployment commit starts empty",async()=>{
  await write(randomUUID(),"DEP01","local","pass","Local test passed");
  const r=await read();assert.equal(r.latest.find(x=>x.scope==="local").outcome,"pass");assert.equal(r.latest.find(x=>x.scope==="hosted").outcome,"fail");
  assert.deepEqual((await read(nextBuild)).latest,[]);assert.equal((await read(nextBuild)).builds[0].build,build);assert.deepEqual((await read("local-0.60")).latest,[]);
  await write(randomUUID(),"DEP01","local","blocked","No local provider",null,"local-0.60");
  assert.equal((await read("local-0.60")).latest[0].outcome,"blocked");
 });
 await check("Migration reapplication retains immutable attempts and previous verification guards",async()=>{
  await db.exec(await migration("20261221_053_060_validation.sql"));
  assert.equal((await read()).history.length,3);assert.equal((await db.query("select count(*)::int as n from sitovela_private.qa_cases")).rows[0].n,41);
  const r=await db.exec(await readFile(new URL("../../supabase/verify-v0.60.sql",import.meta.url),"utf8"));assert.equal(r.length,1);assert.equal(r[0].rows.length,1);console.log(r[0].rows[0]);assert.equal(r[0].rows[0].all_checks_passed,true);
 });
 console.log(n+" V0.53–V0.60 database checks passed");
}finally{await db.close()}
