import {test,expect,type Page} from "@playwright/test";
const origin="http://127.0.0.1:3110";
const read={operation:"read",section:"overview",query:"",page:0,anchor:null};
async function register(page:Page,email:string,business:string){
 await page.goto("/en/register");await page.getByLabel("Full name").fill("Console Test");await page.getByLabel("Business name").fill(business);await page.getByLabel("Email address").fill(email);await page.getByLabel("Password",{exact:true}).fill("fictional-console-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-console-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await expect(page).toHaveURL(/\/en\/verify-email$/);await page.getByLabel("Email address").fill(email);await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
}
test("founder admin gated by MFA, reads scoped records, updates plan and lead, audit log and mobile",async({browser,page} )=>{
 test.setTimeout(80000);
 const other=await browser.newContext();
 try{
  const c=await other.newPage();await register(c,"console-customer@example.com","Console Customer");await c.getByRole("button",{name:"Create workspace"}).click();await expect(c.getByTestId("workspace-summary")).toContainText("Console Customer");await c.getByLabel("Website name").fill("Console Draft");await c.getByRole("button",{name:"Create draft website"}).click();await expect(c.getByTestId("website-draft")).toContainText("Console Draft");
  expect((await c.request.post("/api/admin",{headers:{origin},data:read})).status()).toBe(403);
  const denied=await c.goto("/en/admin");expect(denied?.status()).toBe(404);
  await register(page,"console-founder@example.com","Founder Profile");await page.getByRole("link",{name:"Super administration"}).click();await expect(page.getByRole("heading",{name:"Verify your authenticator"})).toBeVisible();expect((await page.request.post("/api/admin",{headers:{origin},data:read})).status()).toBe(403);
  await page.getByRole("link",{name:"My account",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
  await page.getByRole("button",{name:"Set up or verify authenticator"}).click();await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();await page.getByLabel("Authenticator code").fill("246810");await page.getByRole("button",{name:"Verify authenticator",exact:true}).click();await expect(page.getByTestId("aal2")).toBeVisible();
  await page.getByRole("link",{name:"Super administration"}).click();await expect(page.getByRole("heading",{name:"Super administration",exact:true})).toBeVisible();await expect(page.getByRole("heading",{name:"Development plan distribution"})).toBeVisible();
  await page.screenshot({path:test.info().outputPath("admin-desktop.png"),fullPage:true});
  await page.getByRole("button",{name:"Customers",exact:true}).click();await expect(page.getByText("console-customer@example.com",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Websites",exact:true}).click();await expect(page.getByText("Console Draft",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Workspaces",exact:true}).click();await expect(page.getByRole("row").filter({hasText:"Console Customer"})).toBeVisible();
  await page.getByRole("row").filter({hasText:"Console Customer"}).getByRole("button",{name:"Change plan"}).click();await page.getByLabel("New value").selectOption("professional");await page.getByLabel("Reason for change").fill("Preview professional testing");await page.getByRole("button",{name:"Confirm change"}).click();await expect(page.getByRole("row").filter({hasText:"Console Customer"})).toContainText("Professional");
  await page.getByRole("button",{name:"Leads",exact:true}).click();await expect(page.getByRole("heading",{name:"Demo Enquiry"})).toBeVisible();await page.getByText("Contact and message",{exact:true}).click();await expect(page.getByText("Fictional test lead for administration")).toBeVisible();await page.getByRole("button",{name:"Change status"}).click();await page.getByLabel("New value").selectOption("contacted");await page.getByLabel("Reason for change").fill("Test follow-up recorded");await page.getByRole("button",{name:"Confirm change"}).click();await expect(page.getByText("Contacted",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Audit log",exact:true}).click();await expect(page.getByText("Plan changed",{exact:true})).toBeVisible();await expect(page.getByText("Lead status changed",{exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:844});await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();await expect(page).toHaveURL(/\/it\/admin$/);await expect(page.getByRole("heading",{name:"Super amministrazione",exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath("admin-mobile.png"),fullPage:true});
  await c.goto("/en/account");await expect(c.getByText("Professional entitlements",{exact:true})).toBeVisible();
 }finally{await other.close()}
});
test("admin API rejects anonymous and foreign origin",async({request})=>{
 expect((await request.post("/api/admin",{headers:{origin},data:read})).status()).toBe(401);
 expect((await request.post("/api/admin",{headers:{origin:"https://foreign.example"},data:read})).status()).toBe(403);
});
