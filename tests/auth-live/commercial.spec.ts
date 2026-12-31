import {formatBusinessDateTime} from "../../src/i18n/format";
import {test,expect} from "@playwright/test";
import {createHmac,randomUUID} from "node:crypto";
const origin="http://127.0.0.1:3110";
test("owner creates layout variant, claims a short address and publishes/unpublishes",async({request})=>{
 async function post(api:string,data:object,http=200){const r=await request.post("/api/"+api,{headers:{origin},data});expect(r.status()).toBe(http);return r.json()}
 const email="commercial-alias@example.com",password="fictional-password-123";
 await post("auth",{operation:"register",locale:"en",email,password,confirmation:password,name:"Alias Tester",business:"Alias Test",acknowledged:true});
 await post("auth",{operation:"verify",locale:"en",email,code:"123456"});
 const created=await post("workspace",{operation:"create_workspace",name:"Alias test"});expect(created.status).toBe("workspace_created");
 const html=await (await request.get("/en/workspace")).text();const w=html.match(/workspace=([a-f0-9-]{36})/)?.[1];expect(w).toBeTruthy();
 const scoped=await request.get("/en/workspace?workspace="+w);expect(scoped.status()).toBe(200);expect(await scoped.text()).toContain("Alias test");
 expect((await request.get("/en/workspace?workspace="+randomUUID(),{maxRedirects:0})).status()).toBe(404);
 expect((await request.get("/en/workspace?workspace="+w+"&workspace="+w,{maxRedirects:0})).status()).toBe(404);
 const mfa=await post("mfa",{operation:"enroll"});await post("mfa",{operation:"verify",factorId:mfa.factorId,code:"246810"});
 const operations=await request.get("/en/workspace/operations?module=crm",{maxRedirects:0});
 expect(operations.status()).toBe(307);expect(operations.headers().location).toBe("/en/workspace/operations?workspace="+w+"&module=crm");
 const opsPage=await request.get(operations.headers().location);expect(opsPage.status()).toBe(200);expect(await opsPage.text()).toContain("Alias test");
 const growth=await request.get("/it/workspace/growth?module=analytics",{maxRedirects:0});
 expect(growth.status()).toBe(307);expect(growth.headers().location).toBe("/it/workspace/growth?workspace="+w+"&module=analytics");
 expect((await request.get(growth.headers().location)).status()).toBe(200);
 expect((await request.get("/en/workspace/operations?workspace="+randomUUID(),{maxRedirects:0})).status()).toBe(404);
 expect((await request.get("/en/workspace/operations?workspace="+w+"&workspace="+w,{maxRedirects:0})).status()).toBe(404);
 expect(html).toContain('href="/en/workspace/operations?workspace='+w+'"');
 const start=await post("operations",{action:"starter",workspace:w,request:randomUUID(),name:"Honey studio",locale:"en",template:"atelier",style:"showcase"});expect(start.status).toBe("website_created");const site=start.id;
 const assigned=await post("operations",{action:"aliases",workspace:w});expect(assigned.data).toContainEqual({alias:"honey-studio",site});
 const claim=await post("operations",{action:"alias",workspace:w,site,alias:"honey-studio"});expect(claim.status).toBe("saved");
 expect((await request.get("/s/honey-studio",{maxRedirects:0})).status()).toBe(404);
 const setting=await post("enquiries",{action:"setting",workspace:w,site,enabled:true});expect(setting.status).toBe("saved");
 const payload={action:"submit",site,request:randomUUID(),alias:"Fictional visitor",email:"demo@example.com",message:"Demo enquiry",test:true};
 expect((await post("enquiries",payload,403)).status).toBe("forbidden");
 const pub=await post("builder",{operation:"publication",site,action:"publish",expectedRevision:1,expectedVersion:null,sourceVersion:null,requestId:randomUUID()});expect(pub.status).toBe("publication_saved");
 const entry=await request.get("/s/honey-studio",{maxRedirects:0});expect(entry.status()).toBe(200);expect(entry.headers().location).toBeUndefined();
 const body=await entry.text();expect(body).toContain("Honey studio");expect(body).toContain('href="/s/honey-studio/en/contact"');expect(body).toContain('href="/s/honey-studio"');expect(body).not.toContain('href="/s/'+site+'/en/contact"');
 expect(body).toContain(origin+"/s/honey-studio/en/tools/enquiry");
 expect(body).toContain('property="og:title"');
 const form=await request.get("/s/honey-studio/en/tools/enquiry");expect(form.status()).toBe(200);expect(await form.text()).toContain("Test email");
 expect((await post("enquiries",{...payload,email:"actual@gmail.com"},400)).status).toBe("invalid");
 expect((await post("enquiries",payload)).status).toBe("submitted");
 expect((await post("enquiries",payload)).status).toBe("submitted");
 const inbox=await post("enquiries",{action:"read",workspace:w});expect(inbox.data.records).toHaveLength(1);expect(()=>formatBusinessDateTime(inbox.data.records[0].created_at,"en")).not.toThrow();
 expect((await post("enquiries",{action:"resolve",workspace:w,id:inbox.data.records[0].id,next:"converted"})).status).toBe("saved");
 const crm=await post("operations",{action:"read",workspace:w,module:"crm"});expect(crm.data).toHaveLength(1);expect(crm.data[0].state).toBe("lead");
 const contact=await request.get("/s/honey-studio/en/contact",{maxRedirects:0});expect(contact.status()).toBe(200);expect(await contact.text()).toContain('href="/s/honey-studio"');
 const legacy=await request.get("/s/"+site+"/en/home",{maxRedirects:0});expect(legacy.status()).toBe(307);expect(legacy.headers().location).toContain("/s/honey-studio");
 const renamed=await post("operations",{action:"alias",workspace:w,site,alias:"new-honey-studio"});expect(renamed.status).toBe("saved");
 const previous=await request.get("/s/honey-studio/en/contact",{maxRedirects:0});expect(previous.status()).toBe(307);expect(previous.headers().location).toContain("/s/new-honey-studio/en/contact");
 expect((await request.get("/s/new-honey-studio")).status()).toBe(200);
 expect((await request.get("/s/no-such-alias/en/home",{maxRedirects:0})).status()).toBe(404);
 await post("builder",{operation:"publication",site,action:"unpublish",expectedRevision:1,expectedVersion:pub.version,sourceVersion:null,requestId:randomUUID()});expect((await request.get("/s/honey-studio",{maxRedirects:0})).status()).toBe(404);expect((await request.get("/s/honey-studio/en/contact",{maxRedirects:0})).status()).toBe(404);expect((await request.get("/s/honey-studio/en/tools/enquiry",{maxRedirects:0})).status()).toBe(404);
});

test("webhook verifies signature and refuses live mode before reaching billing",async({request})=>{
 const t=Math.floor(Date.now()/1000),event={id:"evt_fictional",type:"unrelated.test",created:t,livemode:false,data:{object:{}}};
 async function send(data:object,valid=true){const raw=JSON.stringify(data),signature=createHmac("sha256","whsec_fictional_only").update(t+".").update(raw).digest("hex");return request.post("/api/stripe-test-webhook",{headers:{"stripe-signature":`t=${t},v1=${valid?signature:"0".repeat(64)}`,"Content-Type":"application/json"},data:raw})}
 expect((await send(event,false)).status()).toBe(400);expect((await send({...event,livemode:true})).status()).toBe(400);expect((await send(event)).status()).toBe(204);
});
