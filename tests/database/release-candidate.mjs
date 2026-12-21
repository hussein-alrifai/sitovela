import {strict as assert} from "node:assert";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {makeTestDatabase,accessMigration,adminMigration,builderMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase();
const migration=name=>readFile(new URL("../../supabase/migrations/"+name,import.meta.url),"utf8");
const revision="2026-12-21-rc1";
const owner=randomUUID(),other=randomUUID(),founder=randomUUID(),empty=randomUUID(),unconfirmed=randomUUID();
const as=(id,fn,aal="aal1",d=db)=>asRole(d,"authenticated",id,fn,aal),own=fn=>as(owner,fn,"aal2"),admin=fn=>as(founder,fn,"aal2"),anon=fn=>asRole(db,"anon",null,fn),service=fn=>asRole(db,"service_role",null,fn);
const call=(tx,fn,args=[])=>tx.query("select public."+fn+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as result",args).then(r=>r.rows[0].result);
const err=(p,c)=>assert.rejects(p,e=>e.code===c);
const doc={schema:1,template:"forge",default_locale:"it",brand:{name:"Test Studio",tagline:"",logo:null,accent:"#905a3e",palette:"warm",font:"serif",radius:"soft"},pages:[{id:randomUUID(),slug:"home",locale:"it",title:"Home",description:"",nav:true,blocks:[{id:randomUUID(),kind:"hero",title:"Test",body:"Plain text",media:null,alt:"",action_label:"",action_href:"",items:[],layout:"auto"}]}]};
let count=0,w,ow,site,request,feedback,invite,deletion;
const check=async(n,fn)=>{await fn();console.log("PASS "+(++count)+": "+n)};
const userWrite=(op,v)=>own(tx=>call(tx,"sitovela_release_user_write",[op,v]));
const adminWrite=(op,v)=>admin(tx=>call(tx,"sitovela_release_admin_write",[op,v]));
const self=()=>own(tx=>call(tx,"sitovela_release_self"));
const queue=()=>admin(tx=>call(tx,"sitovela_release_admin_read"));
try{
 for(const [id,email,confirmed] of [[owner,"owner@example.com",true],[other,"other@example.com",true],[founder,"founder@example.com",true],[empty,"empty@example.com",true],[unconfirmed,"unconfirmed@example.com",false]])await addTestUser(db,id,email,confirmed);
 await db.exec(await accessMigration());await db.exec(await adminMigration());await db.exec(await builderMigration());await db.exec(await migration("20261221_023_033_business_operations.sql"));await db.exec(await migration("20261221_034_044_commerce_growth.sql"));
 w=await as(owner,tx=>call(tx,"sitovela_create_workspace",["Owner studio"]));ow=await as(other,tx=>call(tx,"sitovela_create_workspace",["Other studio"]));
 site=await as(owner,tx=>call(tx,"sitovela_create_starter",[w,randomUUID(),"Forge site","it",doc]));await db.query("update public.sitovela_workspaces set plan_id='business' where id=$1",[w]);await own(tx=>call(tx,"sitovela_builder_publish",[site,"publish",1,null,null,randomUUID()]));
 await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'super_admin')",[founder]);
 await db.exec(await migration("20261221_045_052_release_candidate.sql"));
 await check("Additive upgrade retains site and locks all six private tables and RPCs",async()=>{
 assert.equal((await own(tx=>call(tx,"sitovela_builder_read",[site]))).document.template,"forge");
 for(const t of ["legal_acknowledgements","privacy_requests","pilot_invites","pilot_feedback","release_checks","release_audit"])await err(own(tx=>tx.query("select * from sitovela_private."+t)),"42501");
 await err(anon(tx=>call(tx,"sitovela_release_self")),"42501");await err(service(tx=>call(tx,"sitovela_release_self")),"42501");await err(as(unconfirmed,tx=>call(tx,"sitovela_release_self")),"42501");await err(own(tx=>call(tx,"sitovela_release_admin_read")),"42501");await err(as(founder,tx=>call(tx,"sitovela_release_admin_read")),"42501");
 assert.equal((await queue()).checks.length,10);
 });
 await check("Versioned acknowledgement is explicit, idempotent and user scoped",async()=>{
 await err(as(owner,tx=>call(tx,"sitovela_release_user_write",["acknowledge",{revision:"old",locale:"it",accepted:true}])),"22023");
 await err(userWrite("acknowledge",{revision,locale:"it",accepted:false}),"22023");
 for(let i=0;i<2;i++)await as(owner,tx=>call(tx,"sitovela_release_user_write",["acknowledge",{revision,locale:"it",accepted:true}]));
 assert.equal((await self()).acknowledgements.length,1);assert.deepEqual((await as(other,tx=>call(tx,"sitovela_release_self"))).acknowledgements,[]);
 });
 await check("Privacy request idempotency, MFA, identity isolation and stale cancellation",async()=>{
 const payload={kind:"access",detail:"Fictional request",confirm:false};await err(as(owner,tx=>call(tx,"sitovela_release_user_write",["request",payload])),"42501");
 request=await userWrite("request",payload);assert.equal(await userWrite("request",payload),request);
 await err(as(other,tx=>call(tx,"sitovela_release_user_write",["cancel_request",{id:request}]),"aal2"),"42501");
 assert.deepEqual((await as(other,tx=>call(tx,"sitovela_release_self"))).requests,[]);
 await adminWrite("privacy_state",{id:request,expected:"submitted",next:"reviewing",response:"Identity review started"});
 await err(userWrite("cancel_request",{id:request}),"42501");
 await err(adminWrite("privacy_state",{id:request,expected:"submitted",next:"reviewing",response:"Stale"}),"40001");
 await adminWrite("privacy_state",{id:request,expected:"reviewing",next:"action_required",response:"Confirm scope"});
 await userWrite("cancel_request",{id:request});assert.equal((await self()).requests[0].state,"cancelled");
 });
 await check("Erasure cannot claim completion while Auth account exists; manual-only",async()=>{
 await err(userWrite("request",{kind:"erasure",detail:"",confirm:false}),"22023");
 deletion=await as(empty,tx=>call(tx,"sitovela_release_user_write",["request",{kind:"erasure",detail:"Test",confirm:true}]),"aal2");
 await adminWrite("privacy_state",{id:deletion,expected:"submitted",next:"reviewing",response:"Review started"});
 await err(adminWrite("privacy_state",{id:deletion,expected:"reviewing",next:"completed",response:"Not actually deleted"}),"23514");
 // Fictional empty account only: simulate manual provider deletion in local fixture.
 await db.query("delete from auth.users where id=$1",[empty]);
 await adminWrite("privacy_state",{id:deletion,expected:"reviewing",next:"completed",response:"Fixture identity removed; manual outcome recorded"});
 assert.equal((await queue()).requests.find(x=>x.id===deletion).auth_present,false);
 });
 await check("Account and site exports require step-up and never disclose other tenants",async()=>{
 await err(as(owner,tx=>call(tx,"sitovela_release_export")),"42501");
 const account=await own(tx=>call(tx,"sitovela_release_export"));assert.equal(account.account.email,"owner@example.com");assert.equal(account.workspaces.length,1);assert.equal(account.workspaces[0].id,w);assert(!JSON.stringify(account).includes("other@example.com"));
 const exported=await own(tx=>call(tx,"sitovela_release_site_export",[w]));assert.equal(exported.sites[0].id,site);assert.equal(exported.sites[0].draft.template,"forge");assert.equal(exported.sites[0].published.template,"forge");
 await err(own(tx=>call(tx,"sitovela_release_site_export",[ow])),"42501");await err(as(other,tx=>call(tx,"sitovela_release_site_export",[w]),"aal2"),"42501");
 });
 await check("Email-bound private beta invite, expiry, version acknowledgement and revocation",async()=>{
 invite=await adminWrite("invite",{email:"owner@example.com",days:14});
 await err(as(other,tx=>call(tx,"sitovela_release_user_write",["join_pilot",{}]),"aal2"),"42501");
 await err(adminWrite("invite",{email:"owner@example.com",days:14}),"40001");
 assert.equal(await userWrite("join_pilot",{}),invite);assert.equal(await userWrite("join_pilot",{}),invite);
 feedback=await userWrite("feedback",{category:"builder",severity:"blocking",title:"Test issue",detail:"Example reproduction"});
 assert.equal((await self()).feedback[0].id,feedback);
 await adminWrite("revoke_invite",{id:invite});
 await err(userWrite("feedback",{category:"builder",severity:"normal",title:"Second issue",detail:"Example"}),"42501");
 await adminWrite("invite",{email:"other@example.com",days:1});
 await as(other,tx=>call(tx,"sitovela_release_user_write",["acknowledge",{revision,locale:"en",accepted:true}]));
 await db.query("update sitovela_private.pilot_invites set expires_at=now()-interval '1 minute' where email='other@example.com'");
 await err(as(other,tx=>call(tx,"sitovela_release_user_write",["join_pilot",{}]),"aal2"),"42501");
 });
 await check("Pilot feedback triage, stale decisions and manual evidence record",async()=>{
 await err(own(tx=>call(tx,"sitovela_release_admin_write",["check",{key:"security",state:"recorded",evidence:"Spoof"}])),"42501");
 await adminWrite("feedback_state",{id:feedback,expected:"new",next:"reviewing",response:"Investigating"});
 await err(adminWrite("feedback_state",{id:feedback,expected:"new",next:"reviewing",response:"Stale"}),"40001");
 await adminWrite("feedback_state",{id:feedback,expected:"reviewing",next:"resolved",response:"Local test corrected"});
 assert.equal((await queue()).blocking_feedback,0);
 await err(adminWrite("check",{key:"security",state:"recorded",evidence:""}),"22023");
 await adminWrite("check",{key:"security",state:"recorded",evidence:"Local fictional test report; independent review pending"});
 assert.equal((await queue()).checks.find(x=>x.key==="security").state,"recorded");
 });
 await check("Reapply migration preserves records and returns one verification row",async()=>{
 await db.exec(await migration("20261221_045_052_release_candidate.sql"));assert.equal((await self()).feedback.length,1);assert.equal((await queue()).checks.find(x=>x.key==="security").state,"recorded");
 const sql=await readFile(new URL("../../supabase/verify-v0.52.sql",import.meta.url),"utf8");
 const r=await db.exec(sql);assert.equal(r.length,1);assert.equal(r[0].rows.length,1);console.log(r[0].rows[0]);assert.equal(r[0].rows[0].all_checks_passed,true);
 });
 await check("Local backup tar restored into separate database; records and permissions survive",async()=>{
 const tar=await db.dumpDataDir("gzip");const restored=new PGlite({loadDataDir:tar});await restored.waitReady;
 try{const r=await as(owner,tx=>call(tx,"sitovela_release_self"),"aal2",restored);assert.equal(r.feedback[0].id,feedback);assert.equal(r.acknowledgements[0].revision,revision);const exp=await as(owner,tx=>call(tx,"sitovela_release_site_export",[w]),"aal2",restored);assert.equal(exp.sites[0].published.template,"forge");await err(as(other,tx=>call(tx,"sitovela_release_site_export",[w]),"aal2",restored),"42501");await err(asRole(restored,"anon",null,tx=>call(tx,"sitovela_release_admin_read")),"42501");assert.equal((await as(founder,tx=>call(tx,"sitovela_release_admin_read"),"aal2",restored)).checks.find(x=>x.key==="security").state,"recorded");}
 finally{await restored.close()}
 });
}finally{await db.close()}
