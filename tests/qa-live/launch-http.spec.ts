import {test,expect} from "@playwright/test";
const origin="http://127.0.0.1:3110";
test("launch review denies unauthenticated, customer and founder without MFA; stays test-only",async({playwright})=>{
 const anon=await playwright.request.newContext({baseURL:origin});
 const customer=await playwright.request.newContext({baseURL:origin});
 const founder=await playwright.request.newContext({baseURL:origin});
 try{
  const post=async(ctx:typeof anon,api:string,data:object,status=200,site=origin)=>{
   const r=await ctx.post("/api/"+api,{headers:{origin:site},data});expect(r.status(),await r.text()).toBe(status);return r.json();
  };
  async function register(ctx:typeof anon,email:string){
   const password="fictional-password-123";
   await post(ctx,"auth",{operation:"register",locale:"en",email,password,confirmation:password,name:"QA Tester",business:"QA Test",acknowledged:true});
   await post(ctx,"auth",{operation:"verify",locale:"en",email,code:"123456"});
  }
  async function mfa(ctx:typeof anon){const v=await post(ctx,"mfa",{operation:"enroll"});await post(ctx,"mfa",{operation:"verify",factorId:v.factorId,code:"246810"})}
  await post(anon,"launch-review",{action:"read"},403);
  await register(customer,"launch-customer@example.com");await mfa(customer);
  await post(customer,"launch-review",{action:"read"},403);
  await post(customer,"launch-review",{action:"email_test"},403);
  await register(founder,"launch-founder@example.com");
  await post(founder,"launch-review",{action:"read"},403);
  await mfa(founder);
  const review=await post(founder,"launch-review",{action:"read"});
  expect(review).toMatchObject({version:"1.02",commercialLaunch:false,emailState:"off",caseCount:41});
  expect(JSON.stringify(review)).not.toContain("sb_secret_fictional");
  await post(founder,"launch-review",{action:"email_test"},503);
  await post(founder,"launch-review",{action:"email_test",to:"other@example.com"},400);
  await post(founder,"launch-review",{action:"read"},403,"https://other.example");
  const page=await founder.get("/en/admin/launch");expect(page.status()).toBe(200);expect(await page.text()).toContain("Commercial launch locked");
 }finally{await anon.dispose();await customer.dispose();await founder.dispose()}
});
