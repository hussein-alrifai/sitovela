import {test,expect,type Page} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const origin="http://127.0.0.1:3110";
async function register(page:Page,email:string,business:string){
 await page.goto("/en/register");await page.getByLabel("Full name").fill("Release Test");await page.getByLabel("Business name").fill(business);await page.getByLabel("Email address").fill(email);await page.getByLabel("Password",{exact:true}).fill("fictional-release-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-release-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await expect(page).toHaveURL(/\/en\/verify-email$/);await page.getByLabel("Email address").fill(email);await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
}
async function mfa(page:Page){
 await page.getByRole("button",{name:"Set up or verify authenticator"}).click();await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();await page.getByLabel("Authenticator code").fill("246810");await page.getByRole("button",{name:"Verify authenticator",exact:true}).click();await expect(page.getByTestId("aal2")).toBeVisible();
}
async function audit(page:Page,include:string){
 const result=await new AxeBuilder({page}).include(include).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
 const violations=result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));await test.info().attach("axe-"+include,{body:JSON.stringify(violations,null,2),contentType:"application/json"});console.log("Accessibility scoped",include,JSON.stringify(violations));expect(violations.filter(v=>["critical","serious"].includes(v.impact??""))).toEqual([]);
}
test("private beta, legal acknowledgement, scoped downloads, manual privacy and feedback review",async({page,browser})=>{
 test.setTimeout(100000);page.setDefaultTimeout(15000);
 const other=await browser.newContext({acceptDownloads:true});
 try{
  const c=await other.newPage();c.setDefaultTimeout(15000);await register(c,"release-pilot@example.com","Pilot Studio");await c.getByRole("button",{name:"Create workspace"}).click();await expect(c.getByTestId("workspace-summary")).toContainText("Pilot Studio");
  await c.getByRole("link",{name:"Privacy & private beta"}).click();await expect(c.getByRole("heading",{name:"Development terms acknowledgement"})).toBeVisible();
  await expect(c.getByRole("button",{name:"Download account JSON"})).toBeDisabled();
  await c.getByRole("checkbox",{name:/I have read/}).check();await c.getByRole("button",{name:"Record acknowledgement"}).click();await expect(c.getByText("Acknowledged ·",{exact:false})).toBeVisible();
  await c.goto("/en/account");await mfa(c);
  await c.goto("/en/account/privacy");await expect(c.getByRole("button",{name:"Download account JSON"})).toBeEnabled();
  const download=c.waitForEvent("download");await c.getByRole("button",{name:"Download account JSON"}).click();expect((await download).suggestedFilename()).toBe("sitoconte-account.json");
  const e=await c.request.post("/api/release",{headers:{origin},data:{action:"export"}});expect(e.ok()).toBeTruthy();expect(e.headers()["cache-control"]).toContain("no-store");const data=await e.json();expect(data.account.email).toBe("release-pilot@example.com");expect(data.profile.name).toBe("Release Test");
  expect((await c.request.post("/api/release-admin",{headers:{origin},data:{action:"read"}})).status()).toBe(403);
  expect((await c.request.post("/api/release",{headers:{origin:"https://foreign.example"},data:{action:"export"}})).status()).toBe(403);
  expect((await c.request.post("/api/release",{headers:{origin},data:{action:"export",user_id:"someone-else"}})).status()).toBe(400);
  await c.getByLabel("Request type").selectOption("erasure");await c.getByLabel("Details (optional)").fill("Fictional deletion inquiry");await c.getByRole("checkbox",{name:/I request account erasure/}).check();await c.getByRole("button",{name:"Submit request"}).click();await expect(c.getByText("Fictional deletion inquiry",{exact:true})).toBeVisible();
  await register(page,"console-founder@example.com","Founder Test");await mfa(page);await page.goto("/en/admin/release");
  await expect(page.getByRole("heading",{name:"Release control centre"})).toBeVisible();await expect(page.getByText("0/10",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Pilot invitations"}).click();await page.getByLabel("Email",{exact:true}).fill("release-pilot@example.com");await page.getByRole("button",{name:"Create invitation"}).click();await expect(page.getByText("release-pilot@example.com",{exact:true})).toBeVisible();
  await c.reload();await expect(c.getByRole("button",{name:"Accept pilot invitation"})).toBeEnabled();await c.getByRole("button",{name:"Accept pilot invitation"}).click();await expect(c.getByRole("button",{name:"Submit pilot feedback"})).toBeVisible();
  await c.locator('select[name="category"]').selectOption("builder");await c.getByLabel("Severity").selectOption("blocking");await c.getByLabel("Feedback title").fill("Pilot test blocker");await c.getByLabel(/Steps, expected result/).fill("Fictional reproduction steps");await c.getByRole("button",{name:"Submit pilot feedback"}).click();await expect(c.getByText("Pilot test blocker",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Privacy queue"}).click();await expect(page.getByText("Fictional deletion inquiry",{exact:true})).toBeVisible();await page.getByLabel("Response / verified outcome").fill("Manual review started");await page.getByRole("button",{name:"Apply status"}).click();await expect(page.getByText("Under review",{exact:true})).toBeVisible();expect(await page.getByLabel("Next status").locator("option").allTextContents()).not.toContain("Completed");
  await page.getByRole("button",{name:"Pilot feedback"}).click();await expect(page.getByText("Pilot test blocker",{exact:true})).toBeVisible();await page.getByLabel("Finding, fix or next action").fill("Checking test issue");await page.getByRole("button",{name:"Update feedback"}).click();await expect(page.getByText("Under review",{exact:true})).toBeVisible();
  await page.getByLabel("Next status").selectOption("resolved");await page.getByLabel("Finding, fix or next action").fill("Fictional issue resolved");await page.getByRole("button",{name:"Update feedback"}).click();await expect(page.getByText("Resolved",{exact:true})).toBeVisible();
  await c.reload();await expect(c.getByText(/Fictional issue resolved/)).toBeVisible();
  await c.setViewportSize({width:390,height:844});expect(await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await audit(c,".release-shell");
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await audit(page,".release-admin");
  await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();await expect(page).toHaveURL(/\/it\/admin\/release$/);await expect(page.getByRole("heading",{name:"Centro controllo rilascio"})).toBeVisible();
  const timings=await c.evaluate(()=>{const t=performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming|undefined;return t?{domContentLoaded:t.domContentLoadedEventEnd,responseEnd:t.responseEnd,transferSize:t.transferSize}:null});
  await test.info().attach("local-navigation-timing",{body:JSON.stringify(timings),contentType:"application/json"});
  const health=await page.request.get("/api/health");expect(await health.json()).toMatchObject({version:"1.02",commercialLaunch:false});expect(health.headers()["content-security-policy"]).toContain("object-src 'none'");
 }finally{await other.close()}
});
