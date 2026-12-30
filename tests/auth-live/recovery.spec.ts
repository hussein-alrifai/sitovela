import {test,expect} from "@playwright/test";
const origin="http://127.0.0.1:3110";
test("MFA recovery uses the isolated provider session; invalid or missing TOTP cannot change password",async({request})=>{
 for(const locale of ["en","it"]){const page=await request.get(`/${locale}/reset-password`);expect(page.ok()).toBeTruthy();expect(await page.text()).toContain('name="mfaCode"')}
 const email="mfa-recovery@example.com",initial="fictional-initial-password-123",replacement="fictional-new-password-456";
 async function auth(data:object,status:string,http=200){const r=await request.post("/api/auth",{headers:{origin},data:{locale:"en",...data}});expect(r.status()).toBe(http);expect(await r.json()).toEqual({status});return r}
 async function mfa(data:object){const r=await request.post("/api/mfa",{headers:{origin},data});expect(r.ok()).toBeTruthy();return r.json()}
 await auth({operation:"register",email,password:initial,confirmation:initial,name:"Recovery Tester",business:"Recovery Test",acknowledged:true},"check_email");
 await auth({operation:"verify",email,code:"123456"},"signed_in");
 const enrolled=await mfa({operation:"enroll"});expect(enrolled.status).toBe("enrolled");
 expect(await mfa({operation:"verify",factorId:enrolled.factorId,code:"246810"})).toEqual({status:"verified"});
 await auth({operation:"logout"},"signed_out");
 const reset={operation:"reset",email,code:"654321",password:replacement,confirmation:replacement};
 const fresh=()=>auth({operation:"forgot",email},"check_email");
 await fresh();await auth(reset,"recovery_mfa_required",403);
 await auth({...reset,mfaCode:"246810"},"invalid_code",400); // consumed email code
 await fresh();await auth({...reset,mfaCode:"000000"},"recovery_mfa_invalid",400);
 expect((await request.storageState()).cookies.filter(c=>c.name.startsWith("sitovela-auth-v1")&&c.value)).toHaveLength(0);
 await auth({operation:"login",email,password:replacement},"invalid_credentials",400);
 await auth({operation:"login",email,password:initial},"signed_in");await auth({operation:"logout"},"signed_out");
 await fresh();await auth({...reset,mfaCode:"246810"},"password_changed");
 expect((await request.storageState()).cookies.filter(c=>c.name.startsWith("sitovela-auth-v1")&&c.value)).toHaveLength(0);
 await auth({operation:"login",email,password:initial},"invalid_credentials",400);
 await auth({operation:"login",email,password:replacement},"signed_in");
 expect((await mfa({operation:"list"})).factors).toEqual([{id:enrolled.factorId}]);
});
test("email-only recovery remains available without an enrolled factor",async({request})=>{
 const email="plain-recovery@example.com",initial="fictional-initial-password-123",replacement="fictional-new-password-456";
 async function auth(data:object,status:string,http=200){const r=await request.post("/api/auth",{headers:{origin},data:{locale:"it",...data}});expect(r.status()).toBe(http);expect(await r.json()).toEqual({status})}
 await auth({operation:"register",email,password:initial,confirmation:initial,name:"Plain Tester",business:"Plain Test",acknowledged:true},"check_email");
 await auth({operation:"verify",email,code:"123456"},"signed_in");await auth({operation:"logout"},"signed_out");
 await auth({operation:"forgot",email},"check_email");await auth({operation:"reset",email,code:"654321",password:replacement,confirmation:replacement},"password_changed");
 expect((await request.storageState()).cookies.filter(c=>c.name.startsWith("sitovela-auth-v1")&&c.value)).toHaveLength(0);
 await auth({operation:"login",email,password:initial},"invalid_credentials",400);await auth({operation:"login",email,password:replacement},"signed_in");
});
