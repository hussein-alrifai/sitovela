import {strict as assert} from "node:assert";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {makeTestDatabase,accessMigration,adminMigration,builderMigration,asRole,addTestUser} from "./fixture.mjs";
const db=await makeTestDatabase();
const migration=name=>readFile(new URL("../../supabase/migrations/"+name,import.meta.url),"utf8");
const owner=randomUUID(),other=randomUUID(),founder=randomUUID();
const as=(id,fn,aal="aal1")=>asRole(db,"authenticated",id,fn,aal),own=fn=>as(owner,fn,"aal2"),anon=fn=>asRole(db,"anon",null,fn),service=fn=>asRole(db,"service_role",null,fn);
const call=(tx,fn,args=[])=>tx.query("select public."+fn+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as result",args).then(r=>r.rows[0].result);
const err=(p,c)=>assert.rejects(p,e=>e.code===c);
const doc={schema:1,template:"forge",default_locale:"it",brand:{name:"Test Studio",tagline:"",logo:null,accent:"#905a3e",palette:"warm",font:"serif",radius:"soft"},pages:[{id:randomUUID(),slug:"home",locale:"it",title:"Home",description:"",nav:true,blocks:[{id:randomUUID(),kind:"hero",title:"Test",body:"Plain text",media:null,alt:"",action_label:"",action_href:"",items:[],layout:"auto"}]}]};
let count=0,w,ow,site,product;
const check=async(n,fn)=>{await fn();console.log("PASS "+(++count)+": "+n)};
const ops=(m,op,v)=>own(tx=>call(tx,"sitovela_operations_write",[w,m,op,v]));
const write=(m,op,v)=>own(tx=>call(tx,"sitovela_growth_write",[w,m,op,v]));
const read=m=>own(tx=>call(tx,"sitovela_growth_read",[w,m])).then(r=>r.data);
const pub=(k,l="it",slug="")=>anon(tx=>call(tx,"sitovela_growth_public",[site,k,l,slug]));
const setting=m=>write(m,"site_setting",{site,enabled:true});
const stock=()=>own(tx=>call(tx,"sitovela_operations_read",[w,"products"])).then(r=>r.data.products[0].stock);
const quote=(items,code="")=>service(tx=>call(tx,"sitovela_store_quote",[site,items,code]));
const submit=(items,id=randomUUID(),code="",expected=1000,fulfillment="pickup")=>service(tx=>call(tx,"sitovela_store_submit",[site,id,items,code,"Demo",fulfillment,expected]));
const transition=(id,expected,next,tracking="",restock=false)=>write("orders","transition",{id,expected,next,tracking,restock});
try{
 for(const [id,email] of [[owner,"owner@example.com"],[other,"other@example.com"],[founder,"founder@example.com"]])await addTestUser(db,id,email,true);
 await db.exec(await accessMigration());await db.exec(await adminMigration());await db.exec(await builderMigration());await db.exec(await migration("20261221_023_033_business_operations.sql"));
 w=await as(owner,tx=>call(tx,"sitovela_create_workspace",["Test owner"]));ow=await as(other,tx=>call(tx,"sitovela_create_workspace",["Test other"]));
 site=await as(owner,tx=>call(tx,"sitovela_create_starter",[w,randomUUID(),"Forge site","it",doc]));await db.query("update public.sitovela_workspaces set plan_id='business' where id=$1",[w]);
 product=await ops("products","create",{sku:"SKU-01",name:"Test product",description:"Demo",price_cents:1000,active:true});await ops("products","stock",{id:product,delta:8,reason:"Stock intake"});
 await db.exec(await migration("20261221_034_044_commerce_growth.sql"));
 const items=[{product,quantity:1}];
 await check("Additive upgrade; enforcement of membership, MFA, plan and private grants",async()=>{
 assert.equal(await stock(),8);await err(as(other,tx=>call(tx,"sitovela_growth_read",[w,"orders"]),"aal2"),"42501");await err(as(other,tx=>call(tx,"sitovela_growth_read",[ow,"blog"]),"aal2"),"42501");
 await err(as(other,tx=>call(tx,"sitovela_growth_write",[ow,"promotions","create",{}]),"aal2"),"42501");
 await err(as(owner,tx=>call(tx,"sitovela_growth_write",[w,"menu","site_setting",{site,enabled:true}])),"42501");
 await err(anon(tx=>call(tx,"sitovela_store_quote",[site,items,""])),"42501");
 await err(own(tx=>tx.query("select * from sitovela_private.store_orders")),"42501");
 assert.equal(await pub("flags"),null);await err(quote(items),"42501");await err(setting("orders"),"23514");
 });
 await check("Publish and opt in; server quote, scoped promotion, no exact stock exposure",async()=>{
 await own(tx=>call(tx,"sitovela_builder_publish",[site,"publish",1,null,null,randomUUID()]));await ops("products","public_tool",{site,enabled:true});await setting("orders");
 assert.equal((await pub("flags")).checkout,true);assert.equal((await pub("store"))[0].available,true);assert(!("stock" in (await pub("store"))[0]));
 await write("promotions","create",{site,code:"DEMO",percent:10,max_uses:1,ends_at:new Date(Date.now()+3600000).toISOString()});
 assert.equal((await quote(items,"DEMO")).total_cents,900);await err(quote([{product:randomUUID(),quantity:1}]),"23514");
 await err(quote([...items,...items]),"22023");await err(submit(items,randomUUID(),"DEMO",999),"40001");
 });
 let order;
 await check("Idempotent submission, promotion reservation, stock confirmation and restock",async()=>{
 const id=randomUUID();order=await submit(items,id,"DEMO",900);assert.equal((await submit(items,id,"DEMO",900)).id,order.id);await err(submit(items,id,"DEMO",900,"shipping"),"40001");
 assert.equal(await stock(),8);await err(quote(items,"DEMO"),"23514");
 await transition(order.id,"pending","confirmed");assert.equal(await stock(),7);await err(transition(order.id,"pending","confirmed"),"40001");
 await transition(order.id,"confirmed","cancelled");assert.equal(await stock(),8);assert.equal((await quote(items,"DEMO")).total_cents,900);
 });
 await check("Shipment, test refund and oversell prevention",async()=>{
 const ship=await submit(items,randomUUID(),"",1000,"shipping");await transition(ship.id,"pending","confirmed");
 await err(transition(ship.id,"confirmed","completed"),"40001");await err(transition(ship.id,"confirmed","shipped"),"22023");
 await transition(ship.id,"confirmed","shipped","DEMO-123");await transition(ship.id,"shipped","completed");await transition(ship.id,"completed","refunded","",true);
 assert.equal(await stock(),8);await err(transition(ship.id,"completed","refunded","",true),"40001");
 const a=await submit([{product,quantity:8}],randomUUID(),"",8000);const b=await submit(items);await transition(a.id,"pending","confirmed");await err(transition(b.id,"pending","confirmed"),"23514");
 await transition(a.id,"confirmed","cancelled");await transition(b.id,"pending","rejected");assert.equal(await stock(),8);
 });
 await check("Menu, article drafts and SEO are opt-in and language scoped",async()=>{
 const item={site,locale:"it",category:"Demo",name:"Dish",description:"Test",allergens:"None declared",price_cents:900,position:0,active:true};
 await write("menu","create",item);assert.equal(await pub("menu"),null);await setting("menu");assert.equal((await pub("menu"))[0].name,"Dish");assert.equal(await pub("menu","en"),null);
 const post={site,locale:"it",slug:"news",title:"Example",excerpt:"Summary",body:"Plain <script> text"};
 const id=await write("blog","create",post);await setting("blog");assert.deepEqual(await pub("blog"),[]);await write("blog","state",{id,expected:"draft",next:"published"});assert.equal((await pub("blog","it","news")).body,post.body);
 await write("blog","edit",{...post,id,title:"Changed"});assert.equal(await pub("blog","it","news"),null);
 await write("seo","save",{site,locale:"it",slug:"home",title:"Custom title",description:"Test"});assert.equal((await pub("seo","it","home")).title,"Custom title");assert.equal(await pub("seo","en","home"),null);
 });
 await check("Aggregate opt-in, scoped support replies, notifications, monitoring",async()=>{
 assert.equal(await service(tx=>call(tx,"sitovela_growth_view",[site])),false);await setting("analytics");
 for(let i=0;i<2;i++)assert.equal(await service(tx=>call(tx,"sitovela_growth_view",[site])),true);
 assert.equal((await read("analytics")).records[0].views,2);
 const id=await write("support","open",{subject:"Test request",category:"technical",body:"Demo"});
 await err(own(tx=>call(tx,"sitovela_support_admin_read")),"42501");await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'super_admin')",[founder]);
 await as(founder,tx=>call(tx,"sitovela_support_admin_change",[id,"open","waiting_customer","Example reply"]),"aal2");
 assert.equal((await read("support")).messages.length,2);await write("support","reply",{id,body:"Thanks"});await write("support","close",{id});
 const notes=await read("notifications");assert(notes.some(n=>n.kind==="support_reply"));await write("notifications","read",{id:notes[0].id});
 assert.equal((await read("monitoring")).product_count,1);assert.equal((await read("monitoring")).sites[0].published,true);
 });
 await check("Connect reservation, service-only binding and no reassignment",async()=>{
 const a=await own(tx=>call(tx,"sitovela_merchant_prepare",[w]));assert.deepEqual(await own(tx=>call(tx,"sitovela_merchant_prepare",[w])),a);
 const args=[w,a.request,"acct_demo",true,false,false];await err(own(tx=>call(tx,"sitovela_merchant_update",args)),"42501");
 assert.equal(await service(tx=>call(tx,"sitovela_merchant_update",args)),true);assert.equal(await service(tx=>call(tx,"sitovela_merchant_update",[w,a.request,"acct_other",true,true,true])),false);
 const r=await read("merchant");assert.equal(r.connected,true);assert(!("account_id" in r));
 });
 await check("Active orders cannot be stranded by hiding products before downgrade",async()=>{
 const pending=await submit(items);
 await ops("products","edit",{id:product,sku:"SKU-01",name:"Test product",description:"Demo",price_cents:1000,active:false});
 await err(db.query("update public.sitovela_workspaces set plan_id='professional' where id=$1",[w]),"23514");
 await transition(pending.id,"pending","rejected");
 await db.query("update public.sitovela_workspaces set plan_id='professional' where id=$1",[w]);
 await err(read("orders"),"42501");assert.equal((await pub("flags")).checkout,false);
 await db.query("update public.sitovela_workspaces set plan_id='business' where id=$1",[w]);
 await ops("products","edit",{id:product,sku:"SKU-01",name:"Test product",description:"Demo",price_cents:1000,active:true});
 });
 await check("All ten read modules and migration rerun preserve order records",async()=>{
 for(const m of ["orders","merchant","menu","blog","analytics","seo","promotions","notifications","support","monitoring"])assert.notEqual(await read(m),null);
 const before=(await read("orders")).orders.length;await db.exec(await migration("20261221_034_044_commerce_growth.sql"));assert.equal((await read("orders")).orders.length,before);
 });
 await check("Single-row verifier confirms 12 tables, 10 RPCs and all guards",async()=>{
 const sql=await readFile(new URL("../../supabase/verify-v0.44.sql",import.meta.url),"utf8");
 const result=await db.exec(sql);assert.equal(result.length,1);assert.equal(result[0].rows.length,1);assert.equal(result[0].rows[0].all_checks_passed,true);console.log(result[0].rows[0]);
 });
}finally{await db.close()}
