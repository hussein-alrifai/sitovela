import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
const origin="http://127.0.0.1:3110";

test("growth address contract: management UUID and public alias remain distinct",async({request})=>{
 async function post(api:string,data:object,status=200){
  const res=await request.post("/api/"+api,{headers:{origin},data});
  expect(res.status(),await res.text()).toBe(status);
  return res.json();
 }
 const email="growth-http-owner@example.com",password="fictional-growth-password-123";
 await post("auth",{operation:"register",locale:"en",email,password,confirmation:password,name:"Growth HTTP",business:"Growth HTTP",acknowledged:true});
 await post("auth",{operation:"verify",locale:"en",email,code:"123456"});
 await post("workspace",{operation:"create_workspace",name:"Growth HTTP"});
 const html=await (await request.get("/en/workspace")).text();
 const workspace=html.match(/workspace=([a-f0-9-]{36})/)?.[1];
 expect(workspace).toBeTruthy();
 const mfa=await post("mfa",{operation:"enroll"});
 await post("mfa",{operation:"verify",factorId:mfa.factorId,code:"246810"});
 const start=await post("operations",{action:"starter",workspace,request:randomUUID(),name:"HTTP Menu",locale:"it",template:"atelier",style:"showcase"});
 expect(start.status).toBe("website_created");
 const site=start.id,alias="http-menu";
 const assigned=await post("operations",{action:"aliases",workspace});
 expect(assigned.data).toContainEqual({alias,site});
 await post("builder",{operation:"publication",site,action:"publish",expectedRevision:1,expectedVersion:null,sourceVersion:null,requestId:randomUUID()});
 const setting=(address:string)=>({action:"write",workspace,module:"menu",operation:"site_setting",value:{site:address,enabled:true}});
 await post("growth",setting(alias),400);
 expect((await post("growth",setting(site))).status).toBe("saved");
 const dish=await post("growth",{action:"write",workspace,module:"menu",operation:"create",value:{site,locale:"it",category:"Demo",name:"Test HTTP dish",description:"Demo",allergens:"Manually checked",price_cents:900,position:0,active:true}});
 expect(dish.status).toBe("saved");
 const menu=await request.get("/s/"+alias+"/it/tools/menu",{maxRedirects:0});
 expect(menu.status()).toBe(200);
 expect(await menu.text()).toContain("Test HTTP dish");
 const legacy=await request.get("/s/"+site+"/it/tools/menu",{maxRedirects:0});
 expect(legacy.status()).toBe(307);expect(legacy.headers().location).toContain("/s/"+alias+"/it/tools/menu");
 const qr=await request.get("/api/menu-qr?site="+alias+"&lang=it");
 expect(qr.status()).toBe(200);expect(qr.headers()["content-type"]).toBe("image/png");
});
