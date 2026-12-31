import {test,expect,type Page} from "@playwright/test";
import {createHash} from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
const origin="http://127.0.0.1:3110",build=createHash("sha256").update("0.60|"+"a".repeat(40)+"|dpl_FictionalQaTest1234").digest("hex");
async function register(page:Page,email:string){
 await page.goto("/en/register");await page.getByLabel("Full name").fill("QA Fictional");await page.getByLabel("Business name").fill("QA Studio");await page.getByLabel("Email address").fill(email);await page.getByLabel("Password",{exact:true}).fill("fictional-test-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-test-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await expect(page).toHaveURL(/\/en\/verify-email$/);await page.getByLabel("Email address").fill(email);await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
}
async function mfa(page:Page){await page.getByRole("button",{name:"Set up or verify authenticator"}).click();await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();await page.getByLabel("Authenticator code").fill("246810");await page.getByRole("button",{name:"Verify authenticator",exact:true}).click();await expect(page.getByTestId("aal2")).toBeVisible()}
test("QA evidence tied to build, local vs hosted, immutable retry, founder MFA, download, mobile",async({page,browser})=>{
 test.setTimeout(90000);page.setDefaultTimeout(15000);
 expect((await page.request.post("/api/qa",{headers:{origin},data:{action:"read"}})).status()).toBe(403);
 const other=await browser.newContext();
 try{
  const c=await other.newPage();await register(c,"qa-customer@example.com");await mfa(c);
  expect((await c.request.post("/api/qa",{headers:{origin},data:{action:"read"}})).status()).toBe(403);
  await register(page,"console-founder@example.com");expect((await page.request.post("/api/qa",{headers:{origin},data:{action:"read"}})).status()).toBe(403);
  await mfa(page);await page.goto("/en/admin/qa");await expect(page.getByRole("heading",{name:"Website validation centre"})).toBeVisible();await expect(page.getByTestId("qa-untested")).toHaveText("41");await expect(page.getByText("Not ready for launch",{exact:true})).toBeVisible();
  const get=async()=>{const r=await page.request.post("/api/qa",{headers:{origin},data:{action:"read"}});expect(r.ok(),await r.text()).toBe(true);expect(r.headers()["cache-control"]).toContain("no-store");const v=await r.json();expect(v.data.build).toBe(build);expect(JSON.stringify(v)).not.toContain("sb_secret_fictional_test_only");expect(JSON.stringify(v)).not.toContain("sb_publishable_fictional_test_only");expect(JSON.stringify(v)).not.toContain("127.0.0.1:3111");return v};
  expect((await get()).data.history).toHaveLength(0);
  const post=async(data:object)=>page.request.post("/api/qa",{headers:{origin},data});
  expect((await page.request.post("/api/qa",{headers:{origin:"https://foreign.example"},data:{action:"read"}})).status()).toBe(403);
  expect((await page.request.post("/api/qa",{headers:{origin,"content-type":"application/json"},data:"{"})).status()).toBe(400);
  expect((await post({action:"record",build:"b".repeat(64),caseId:"DEP01",scope:"hosted",outcome:"pass",evidence:"Fictional stale build",requestId:crypto.randomUUID(),expected:null})).status()).toBe(409);
  await page.getByLabel("Evidence / issue reference (no secrets)").fill("Fictional hosted test passed");await page.getByRole("button",{name:"Record result"}).click();await expect(page.getByTestId("qa-pass")).toHaveText("1");
  const latest=(await get()).data.latest[0];expect(latest.scope).toBe("hosted");
  await page.getByLabel("Actual outcome").selectOption("fail");await page.getByLabel("Evidence / issue reference (no secrets)").fill("Fictional hosted retest failed");await page.getByRole("button",{name:"Record result"}).click();await expect(page.getByTestId("qa-fail")).toHaveText("1");await expect(page.getByTestId("qa-pass")).toHaveText("0");
  const stale={action:"record",build,caseId:"DEP01",scope:"hosted",outcome:"pass",evidence:"Fictional stale result",requestId:crypto.randomUUID(),expected:latest.id};expect((await post(stale)).status()).toBe(409);
  await page.getByRole("radio",{name:"Local / fictional provider"}).check();await expect(page.getByTestId("qa-untested")).toHaveText("41");
  await page.getByLabel("Evidence / issue reference (no secrets)").fill("Fictional local result");await page.getByLabel("Actual outcome").selectOption("pass");await page.getByRole("button",{name:"Record result"}).click();await expect(page.getByTestId("qa-pass")).toHaveText("1");
  const v=await get();expect(v.data.latest).toHaveLength(2);expect(v.data.history).toHaveLength(3);const archived=await post({action:"archive",build});expect(archived.ok()).toBe(true);expect((await archived.json()).data.history).toHaveLength(3);
  const dl=page.waitForEvent("download");await page.getByRole("button",{name:"Export evidence JSON"}).click();expect((await dl).suggestedFilename()).toBe("sitoconte-qa-"+build.slice(0,12)+".json");
  await page.getByLabel("Search cases").fill("AUTH04");await expect(page.getByRole("button",{name:/AUTH04/})).toBeVisible();await page.getByRole("button",{name:/AUTH04/}).click();await expect(page.getByRole("heading",{name:/AUTH04/})).toBeVisible();
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  const ax=await new AxeBuilder({page}).include(".qa-shell").withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();console.log("QA axe:",JSON.stringify(ax.violations.map(v=>({id:v.id,impact:v.impact}))));expect(ax.violations.filter(v=>["serious","critical"].includes(v.impact??""))).toEqual([]);
  await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();await expect(page).toHaveURL(/\/it\/admin\/qa$/);await expect(page.getByRole("heading",{name:"Centro verifica sito"})).toBeVisible();
 }finally{await other.close()}
});
