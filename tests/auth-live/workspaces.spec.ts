import {test,expect,type Page} from "@playwright/test";
import {randomUUID} from "node:crypto";
async function register(page:Page,email:string,business:string){
 await page.goto("/en/register");await page.getByLabel("Full name").fill("Workspace Tester");await page.getByLabel("Business name").fill(business);await page.getByLabel("Email address").fill(email);
 await page.getByLabel("Password",{exact:true}).fill("fictional-test-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-test-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await page.getByLabel("Email address").fill(email);await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
}
test("verified tenant creates a workspace and drafts; another tenant cannot see or write them",async({browser,page})=>{
 await register(page,"workspace-a@example.com","A Studio");await expect(page.getByLabel("Workspace name")).toHaveValue("A Studio");await page.getByRole("button",{name:"Create workspace"}).click();await expect(page.getByTestId("workspace-summary")).toContainText("A Studio");
 await page.getByLabel("Website name").fill("A Secret Website");await page.getByLabel("Website language").selectOption("en");
 const apiRequest=page.waitForRequest(r=>r.url().endsWith("/api/workspace")&&r.method()==="POST");await page.getByRole("button",{name:"Create draft website"}).click();const payload=(await apiRequest).postDataJSON();await expect(page.getByTestId("website-draft")).toContainText("A Secret Website");await expect(page.getByTestId("website-draft")).toContainText("English");
 // Actual same-origin API retries with the same request ID are idempotent.
 const repeat=await page.request.post("/api/workspace",{headers:{origin:"http://127.0.0.1:3110"},data:payload});expect(repeat.status()).toBe(200);await page.reload();await expect(page.getByTestId("website-draft")).toHaveCount(1);await page.screenshot({path:test.info().outputPath("workspace-desktop.png"),fullPage:true});
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();await expect(page.getByTestId("workspace-summary")).toContainText("A Studio");await expect(page.getByTestId("website-draft")).toContainText("Bozza");await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath("workspace-mobile.png"),fullPage:true});
 const other=await browser.newContext();try{
  const b=await other.newPage();await register(b,"workspace-b@example.com","B Studio");await expect(b.getByLabel("Workspace name")).toHaveValue("B Studio");await b.getByRole("button",{name:"Create workspace"}).click();await expect(b.getByTestId("workspace-summary")).toContainText("B Studio");await expect(b.getByTestId("website-draft")).toHaveCount(0);await expect(b.getByText("A Secret Website")).toHaveCount(0);
  const foreign=await b.request.post("/api/workspace",{headers:{origin:"http://127.0.0.1:3110"},data:{...payload,requestId:randomUUID(),name:"Foreign mutation"}});expect(foreign.status()).toBe(403);
  const forged=await b.request.post("/api/workspace",{headers:{origin:"http://127.0.0.1:3110"},data:{operation:"create_workspace",name:"Forgery",owner_user_id:randomUUID()}});expect(forged.status()).toBe(400);
  await b.getByLabel("Website name").fill("B Website");await b.getByRole("button",{name:"Create draft website"}).click();await expect(b.getByTestId("website-draft")).toHaveCount(1);await expect(b.getByTestId("website-draft")).toContainText("B Website");
  await page.reload();await expect(page.getByTestId("website-draft")).toHaveCount(1);await expect(page.getByTestId("website-draft")).toContainText("A Secret Website");
 }finally{await other.close()}
});
test("workspace API refuses unauthenticated and cross-origin writes",async({request})=>{
 const denied=await request.post("/api/workspace",{headers:{origin:"http://127.0.0.1:3110"},data:{operation:"create_workspace",name:"Anonymous"}});expect(denied.status()).toBe(401);expect(denied.headers()["cache-control"]).toContain("no-store");
 const cross=await request.post("/api/workspace",{headers:{origin:"https://other.example"},data:{operation:"create_workspace",name:"Cross site"}});expect(cross.status()).toBe(403);
});
