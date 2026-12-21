import {expect,test} from "@playwright/test";
async function fill(page:import("@playwright/test").Page){
 await page.getByLabel("Full name").fill("Sample Founder");
 await page.getByLabel("Email address").fill("test@example.com");
 await page.getByLabel("Business name").fill("Fictional Store");
 await page.getByLabel(/Your message|Project requirements|What would you like to see/).fill("An invented project to test the request.");
 await page.getByRole("checkbox",{name:"I understand this is a test. I am using fictional contact details."}).check();
}
test("bilingual contact navigation and complete default test enquiry",async({page})=>{
 await page.goto("/en");
 await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Contact",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/contact$/);
 await expect(page.getByTestId("intake-mode")).toContainText("Development test mode");
 await fill(page);
 await page.getByRole("button",{name:"Test enquiry"}).click();
 await expect(page.getByTestId("lead-receipt")).toContainText("Test request completed");
 await expect(page.getByTestId("lead-receipt")).toContainText("Nothing was saved or emailed");
 await page.getByRole("button",{name:"Start another enquiry"}).click();
 await expect(page.getByLabel("Full name")).toHaveValue("");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/contact$/);
 await expect(page.getByTestId("intake-mode")).toContainText("Modalità di test in sviluppo");
});
test("pricing estimate hand-off preserves template, plan, extras and language",async({page})=>{
 await page.goto("/en/pricing?plan=business&billing=annual&creation=managed&template=atelier&x-page=2#configure");
 await page.getByRole("link",{name:"Request a quotation"}).click();
 await expect(page).toHaveURL(/\/en\/contact\?.*kind=quote/);
 await expect(page.getByTestId("contact-estimate")).toContainText("Atelier");
 await expect(page.getByTestId("contact-estimate")).toContainText("€1,267");
 await expect(page.getByRole("radio",{name:/Request a quotation/})).toBeChecked();
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page.getByTestId("contact-estimate")).toContainText("Atelier");
 await page.getByRole("link",{name:"EN — English",exact:true}).click();
 await fill(page);
 await page.getByRole("checkbox",{name:"Include this configuration with my enquiry"}).uncheck();
 const requestPromise=page.waitForRequest(r=>r.url().endsWith("/api/leads")&&r.method()==="POST");
 await page.getByRole("button",{name:"Test enquiry"}).click();
 expect((await requestPromise).postDataJSON().context).toBe("");
 await expect(page.getByTestId("lead-receipt")).toBeVisible();
});
test("template demo request, API failure retry and successful receipt",async({page})=>{
 await page.goto("/en/templates/studio");
 await page.getByRole("link",{name:"Request a guided demo"}).click();
 await expect(page.getByRole("radio",{name:/Request a demo/})).toBeChecked();
 await expect(page.getByTestId("contact-estimate")).toContainText("Studio");
 await fill(page);
 const ids:string[]=[];
 await page.route("**/api/leads",async route=>{
  ids.push(route.request().postDataJSON().requestId);
  if(ids.length===1)await route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({status:"unavailable"})});
  else await route.continue();
 });
 await page.getByRole("button",{name:"Test enquiry"}).click();
 await expect(page.locator(".contact-error")).toContainText("We could not confirm submission");
 await page.getByRole("button",{name:"Test enquiry"}).click();
 await expect(page.getByTestId("lead-receipt")).toBeVisible();
 expect(ids[0]).toBe(ids[1]);
});
test("contact mobile and intermediate widths in both themes",async({page})=>{
 for(const width of [320,390,1150,1440]){
  await page.setViewportSize({width,height:820});
  await page.goto("/it/contact?kind=quote&estimate=1&template=atelier&plan=business");
  await page.getByRole("combobox",{name:"Aspetto"}).selectOption("light");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBeTruthy();
  await page.getByRole("combobox",{name:"Aspetto"}).selectOption("dark");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBeTruthy();
 }
});
test("same-origin API tests with malformed and forged request fields",async({request})=>{
 const root="http://127.0.0.1:3100";
 const data={requestId:"0f01fd01-7714-4b53-a2f7-f0050f0ca6a1",locale:"en",kind:"quote",name:"Sample",email:"sample@example.com",business:"",phone:"",message:"Fictional test data",context:"estimate=1&plan=business",acknowledged:true,website:""};
 const valid=await request.post("/api/leads",{headers:{origin:root},data});expect(valid.status()).toBe(200);expect(await valid.json()).toMatchObject({status:"demo"});
 expect((await request.post("/api/leads",{headers:{origin:"https://another.example"},data})).status()).toBe(403);
 expect((await request.post("/api/leads",{headers:{origin:root},data:{...data,firstYear:0}})).status()).toBe(400);
 expect((await request.post("/api/leads",{headers:{origin:root},data:{...data,website:"bot"}})).status()).toBe(400);
 expect((await request.get("/api/leads")).status()).toBe(405);
});
test("no-JavaScript contact page does not advertise an active submission",async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL:"http://127.0.0.1:3100"});
 try{const page=await context.newPage();await page.goto("/en/contact");await expect(page.getByRole("button",{name:"Test enquiry"})).toBeDisabled();await expect(page.getByText("Enable JavaScript to submit this form.")).toBeVisible();}finally{await context.close()}
});
