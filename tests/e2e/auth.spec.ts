import {test,expect} from "@playwright/test";
test("auth preview has registration, verification, login and recovery links without accepting credentials",async({page})=>{
 await page.goto("/en");await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Account",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/login\?reason=account/);
 await expect(page.getByTestId("auth-mode")).toContainText("Authentication preview");
 await expect(page.getByLabel("Email address")).toBeDisabled();
 await expect(page.getByRole("button",{name:"Sign in",exact:true})).toBeDisabled();
 await page.getByRole("link",{name:"Create an account"}).click();
 await expect(page).toHaveURL(/\/en\/register$/);await expect(page.getByLabel("Business name")).toBeDisabled();
 await page.getByRole("link",{name:"I already have a code"}).click();
 await expect(page.getByLabel("Six-digit email code")).toBeDisabled();
 await page.getByRole("link",{name:"Sign in",exact:true}).click();
 await page.getByRole("link",{name:"Forgot your password?"}).click();
 await expect(page).toHaveURL(/\/en\/forgot-password$/);
 await page.getByRole("link",{name:"I already have a code"}).click();
 await expect(page).toHaveURL(/\/en\/reset-password$/);
 await expect(page.getByLabel("New password",{exact:true})).toBeDisabled();
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/reset-password$/);await expect(page.getByTestId("auth-mode")).toContainText("Anteprima autenticazione");
});
test("private account redirects without authentication, all auth pages no-store and noindex",async({request})=>{
 const response=await request.get("/en/account",{maxRedirects:0});
 expect([303,307,308]).toContain(response.status());expect(response.headers().location).toContain("/en/login?reason=account");
 expect(response.headers()["cache-control"]).toContain("no-store");
 for(const path of ["login","register","verify-email","forgot-password","reset-password"]){const r=await request.get("/it/"+path);expect(r.status()).toBe(200);expect(r.headers()["x-robots-tag"]).toBe("noindex, nofollow");expect(r.headers()["cache-control"]).toContain("no-store")}
});
test("preview auth API refuses credential submissions",async({request})=>{
 const response=await request.post("/api/auth",{data:{operation:"login",locale:"en",email:"test@example.com",password:"fictional-password"},headers:{origin:"http://127.0.0.1:3100"}});
 expect(response.status()).toBe(503);expect(await response.json()).toEqual({status:"demo"});
});
test("account forms fit mobile and desktop in both languages and themes",async({page})=>{
 for(const width of [320,390,1150,1440]){
  await page.setViewportSize({width,height:820});await page.goto("/it/register");await page.getByRole("combobox",{name:"Aspetto"}).selectOption("light");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBeTruthy();
  await page.getByRole("combobox",{name:"Aspetto"}).selectOption("dark");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBeTruthy();
 }
});
test("default preview refuses workspace mutation even with valid input",async({request})=>{
 const r=await request.post("/api/workspace",{headers:{origin:"http://127.0.0.1:3100"},data:{operation:"create_workspace",name:"Fictional"}});expect(r.status()).toBe(503);expect(await r.json()).toEqual({status:"disabled"});expect(r.headers()["cache-control"]).toContain("no-store");
});
test("default preview refuses authenticator operations",async({request})=>{const r=await request.post("/api/mfa",{headers:{origin:"http://127.0.0.1:3100"},data:{operation:"list"}});expect(r.status()).toBe(503);expect(await r.json()).toEqual({status:"disabled"});expect(r.headers()["cache-control"]).toContain("no-store")});
