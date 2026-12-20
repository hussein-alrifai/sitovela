import {strict as assert} from "node:assert";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {makeTestDatabase,accessMigration,adminMigration,builderMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase();
const migration=()=>readFile(new URL("../../supabase/migrations/20261221_023_033_business_operations.sql",import.meta.url),"utf8");
let count=0;async function check(n,fn){await fn();console.log("PASS "+(++count)+": "+n)}
const owner=randomUUID(),other=randomUUID(),founder=randomUUID();
const as=(id,fn,aal="aal1")=>asRole(db,"authenticated",id,fn,aal),own=fn=>as(owner,fn,"aal2"),anon=fn=>asRole(db,"anon",null,fn),service=fn=>asRole(db,"service_role",null,fn);
const call=(tx,fn,args=[])=>tx.query("select public."+fn+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as result",args).then(r=>r.rows[0].result);
const err=(p,c)=>assert.rejects(p,e=>e.code===c);
const doc=template=>({schema:1,template,default_locale:"it",brand:{name:"Test Studio",tagline:"",logo:null,accent:"#905a3e",palette:"warm",font:"serif",radius:"soft"},pages:[{id:randomUUID(),slug:"home",locale:"it",title:"Home",description:"",nav:true,blocks:[{id:randomUUID(),kind:"hero",title:"Test",body:"Plain text",media:null,alt:"",action_label:"",action_href:"",items:[],layout:"auto"}]}]});
let w,ow,site,otherSite,contact,staff,slot,slot2,product,domain,managed,version,bill,booking;
const write=(m,op,v)=>own(tx=>call(tx,"sitovela_operations_write",[w,m,op,v]));
const read=m=>own(tx=>call(tx,"sitovela_operations_read",[w,m])).then(r=>r.data);
const contactData={name:"Test contact",email:"test@example.com",phone:"",notes:"Example",state:"lead"};
const productData={sku:"SKU-01",name:"Test product",description:"Demo",price_cents:1299,active:true};
const fiscal={legal_name:"Test company",vat:"TEST",tax_code:"",address:"Test street",postal_code:"00000",city:"Test",country:"IT",recipient_code:"",pec:""};
const time=(h)=>new Date(Date.now()+h*3600000).toISOString();
try{
 for(const [id,email] of [[owner,"owner@example.com"],[other,"other@example.com"],[founder,"founder@example.com"]])await addTestUser(db,id,email,true);
 await db.exec(await accessMigration());await db.exec(await adminMigration());await db.exec(await builderMigration());
 w=await as(owner,tx=>call(tx,"sitovela_create_workspace",["Test owner"]));ow=await as(other,tx=>call(tx,"sitovela_create_workspace",["Test other"]));
 otherSite=await as(other,tx=>call(tx,"sitovela_create_website",[ow,randomUUID(),"Previous site","it"]));
 await db.exec(await migration());
 await check("V0.22 website survives and Forge starter atomically saves, retry is idempotent",async()=>{
  assert.equal((await as(other,tx=>call(tx,"sitovela_builder_read",[otherSite]))).revision,0);
  const req=randomUUID(),d=doc("forge");site=await as(owner,tx=>call(tx,"sitovela_create_starter",[w,req,"Forge site","it",d]));
  assert.equal((await as(owner,tx=>call(tx,"sitovela_builder_read",[site]))).document.template,"forge");
  assert.equal(await as(owner,tx=>call(tx,"sitovela_create_starter",[w,req,"Forge site","it",d])),site);
  await err(as(owner,tx=>call(tx,"sitovela_create_starter",[w,req,"Forge site","it",doc("pulse")])),"40001");
 });
 await check("MFA, workspace and plan checks",async()=>{
  await err(as(owner,tx=>call(tx,"sitovela_operations_write",[w,"crm","create",contactData])),"42501");
  await err(as(other,tx=>call(tx,"sitovela_operations_read",[w,"crm"]),"aal2"),"42501");
  await err(write("products","create",productData),"42501");await err(write("staff","create",{name:"Demo"}),"42501");
  await db.query("update public.sitovela_workspaces set plan_id='business' where id=$1",[w]);
 });
 await check("CRM CRUD restricted by tenant; archive",async()=>{
  contact=await write("crm","create",contactData);assert.equal((await read("crm"))[0].name,"Test contact");
  await err(as(other,tx=>call(tx,"sitovela_operations_write",[ow,"crm","edit",{...contactData,id:contact}]),"aal2"),"42501");
  await write("crm","edit",{...contactData,id:contact,state:"customer"});assert.equal((await read("crm"))[0].state,"customer");
 });
 await check("managed project founder permission and transitions",async()=>{
  managed=await write("managed","create",{site,brief:"Example design request"});
  await err(own(tx=>call(tx,"sitovela_ops_admin_read")),"42501");
  await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'super_admin')",[founder]);
  await err(as(founder,tx=>call(tx,"sitovela_ops_admin_read")),"42501");
  await as(founder,tx=>call(tx,"sitovela_ops_admin_change",["managed",managed,"requested","accepted","Review done"]),"aal2");
  assert.equal((await read("managed"))[0].state,"accepted");
  await err(as(founder,tx=>call(tx,"sitovela_ops_admin_change",["managed",managed,"accepted","complete","Wrong state"]),"aal2"),"40001");
 });
 await check("pending domain does not route; activation only with published site",async()=>{
  domain=await write("domains","create",{site,hostname:"example-test.com"});
  assert.equal(await anon(tx=>call(tx,"sitovela_resolve_domain",["example-test.com"])),null);
  await db.query("update sitovela_private.customer_domains set state='active',approved_at=now() where id=$1",[domain]);
  assert.equal(await anon(tx=>call(tx,"sitovela_resolve_domain",["example-test.com"])),null);
  version=(await own(tx=>call(tx,"sitovela_builder_publish",[site,"publish",1,null,null,randomUUID()]))).version;
  assert.equal((await anon(tx=>call(tx,"sitovela_resolve_domain",["example-test.com"]))).site,site);
 });
 await check("staff, non-overlap, appointment exclusivity",async()=>{
  staff=await write("staff","create",{name:"Demo staff"});
  const start=time(48),end=time(49);slot=await write("bookings","slot",{staff,start,end,service:"Test slot"});
  await err(write("bookings","slot",{staff,start,end,service:"Overlap"}),"23514");
  const a=await write("bookings","book",{slot,contact});await err(write("bookings","book",{slot,contact}),"23505");
  await err(write("staff","disable",{id:staff}),"23514");await write("bookings","status",{id:a,state:"cancelled"});
  slot2=await write("bookings","slot",{staff,start:time(50),end:time(51),service:"Second slot"});
 });
 await check("catalogue inventory and downgrade protections",async()=>{
  product=await write("products","create",productData);await write("products","stock",{id:product,delta:8,reason:"Stock intake"});
  await err(write("products","stock",{id:product,delta:-9,reason:"Too many"}),"42501");assert.equal((await read("products")).products[0].stock,8);
  await err(db.query("update public.sitovela_workspaces set plan_id='professional' where id=$1",[w]),"23514");
  assert.equal((await read("products")).movements.length,1);
 });
 await check("public list is opt-in and excludes private identifiers and quantities",async()=>{
  assert.equal(await anon(tx=>call(tx,"sitovela_public_tools",[site])),null);
  await write("products","public_tool",{site,enabled:true});await write("bookings","public_tool",{site,enabled:true});
  const t=await anon(tx=>call(tx,"sitovela_public_tools",[site]));assert.equal(t.products[0].available,true);assert(!("sku" in t.products[0]));assert(!("stock" in t.products[0]));assert.equal(t.slots.length,2);
 });
 await check("service-only request; replay; manual acceptance creates appointment atomically",async()=>{
  const args=[site,slot2,randomUUID(),"Demo guest","demo@example.com"];
  await err(anon(tx=>call(tx,"sitovela_public_booking_request",args)),"42501");
  booking=await service(tx=>call(tx,"sitovela_public_booking_request",args));assert.equal(await service(tx=>call(tx,"sitovela_public_booking_request",args)),booking);
  assert.equal((await read("bookings")).appointments.length,1);await write("bookings","request_decision",{id:booking,state:"accepted"});
  assert.equal((await read("bookings")).appointments.length,2);await err(write("bookings","request_decision",{id:booking,state:"accepted"}),"40001");
 });
 await check("fiscal snapshot stays unchanged after profile update",async()=>{
  await write("fiscal","profile",fiscal);const id=await write("fiscal","draft",{reference:"TEST",amount_cents:1900,description:"Draft"});
  await write("fiscal","profile",{...fiscal,legal_name:"Changed"});await write("fiscal","review",{id});await write("fiscal","export",{id});
  assert.equal((await read("fiscal")).drafts[0].profile_snapshot.legal_name,"Test company");assert.equal((await read("fiscal")).drafts[0].state,"exported");
 });
 await check("test subscription reservation, service event deduplication and stale event rejection",async()=>{
  bill=await own(tx=>call(tx,"sitovela_billing_prepare",[w,"essential","monthly"]));assert.deepEqual(await own(tx=>call(tx,"sitovela_billing_prepare",[w,"essential","monthly"])),bill);
  await err(own(tx=>call(tx,"sitovela_billing_link",[w,bill.request,"cs_test_demo"])),"42501");
  assert(await service(tx=>call(tx,"sitovela_billing_link",[w,bill.request,"cs_test_demo"])));
  const args=[w,bill.request,"evt_test","customer.subscription.created",1000,"cus_demo","sub_demo","active","essential","monthly"];
  assert(await service(tx=>call(tx,"sitovela_billing_apply",args)));assert(await service(tx=>call(tx,"sitovela_billing_apply",args)));
  await service(tx=>call(tx,"sitovela_billing_apply",[w,bill.request,"evt_old","customer.subscription.updated",999,"cus_demo","sub_demo","past_due","essential","monthly"]));
  assert.equal((await read("billing")).state,"active");assert.equal((await own(tx=>call(tx,"sitovela_operations_read",[w,"billing"]))).plan,"business");
 });
 await check("unpublish revokes domain and catalogue; no direct access; upgrade rerun preserves rows",async()=>{
  await own(tx=>call(tx,"sitovela_builder_publish",[site,"unpublish",1,version,null,randomUUID()]));
  assert.equal(await anon(tx=>call(tx,"sitovela_public_tools",[site])),null);assert.equal(await anon(tx=>call(tx,"sitovela_resolve_domain",["example-test.com"])),null);
  await err(own(tx=>tx.query("select * from sitovela_private.crm_contacts")),"42501");
  await db.exec(await migration());assert.equal((await read("products")).products[0].stock,8);
 });
 await check("read-only verifier confirms private grants and scoped RPCs",async()=>{
  const [tables,rpcs,guards]=await db.exec(await readFile(new URL("../../supabase/verify-v0.33.sql",import.meta.url),"utf8"));
  assert.equal(tables.rows.length,15);assert(tables.rows.every(r=>r.rls_enabled&&!r.authenticated_access&&!r.anon_access&&!r.service_access));
  assert.equal(rpcs.rows.length,12);for(const r of rpcs.rows){assert(r.prosecdef);if(["sitovela_resolve_domain","sitovela_public_tools"].includes(r.proname)){assert(r.authenticated_execute&&r.anon_execute&&!r.service_execute)}else if(["sitovela_billing_link","sitovela_billing_apply","sitovela_public_booking_request"].includes(r.proname)){assert(r.service_execute&&!r.authenticated_execute&&!r.anon_execute)}else{assert(r.authenticated_execute&&!r.anon_execute&&!r.service_execute)}}
  assert(guards.rows[0].plan_guard&&guards.rows[0].unique_booking_guard);
 });
 console.log(count+" V0.23–V0.33 database checks passed");
}finally{await db.close()}
