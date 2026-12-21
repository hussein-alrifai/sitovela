import {test,expect} from "@playwright/test";
const origin="http://127.0.0.1:3110",provider="http://127.0.0.1:3111",email="pause-existing@example.com",password="fictional-existing-password";
test("Pause registration and public test actions without locking out existing verified user",async({page,request})=>{
 test.setTimeout(60000);
 // Provision a fictional existing identity directly in LOCAL test fixture only, not the real provider.
 const signup=await request.post(provider+"/auth/v1/signup",{data:{email,password,data:{full_name:"Existing Fictional",business_name:"Existing Studio"}}});expect(signup.ok()).toBe(true);
 const verify=await request.post(provider+"/auth/v1/verify",{data:{email,token:"123456",type:"email"}});expect(verify.ok()).toBe(true);
 await page.goto("/en/register");await expect(page.getByText(/New registration is paused/)).toBeVisible();await expect(page.getByRole("button",{name:"Create account",exact:true})).toBeDisabled();
 const r=await request.post("/api/auth",{headers:{origin},data:{operation:"register",locale:"en",email:"blocked@example.com",password,confirmation:password,name:"Fictional",business:"Test Studio",acknowledged:true}});expect(r.status()).toBe(403);expect(await r.json()).toEqual({status:"registration_closed"});
 for(const path of ["/api/public-booking","/api/public-growth"]){const response=await request.post(path,{headers:{origin},data:{action:"view"}});expect(response.status()).toBe(503);expect(response.headers()["cache-control"]).toContain("no-store")}
 await page.goto("/en/login");await page.getByLabel("Email address").fill(email);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Sign in",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);await expect(page.getByLabel("Workspace name",{exact:true})).toHaveValue("Existing Studio");
 await page.getByRole("button",{name:"Create workspace"}).click();await expect(page.getByTestId("workspace-summary")).toContainText("Existing Studio");
});
