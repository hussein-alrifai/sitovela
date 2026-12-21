import {expect,test} from "@playwright/test";
import {templateIds,templatePlan} from "../../src/config/templates";
test("gallery navigation, category filters, search and locale switch",async({page})=>{
 await page.goto("/en");
 await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Templates",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/templates$/);
 await expect(page.locator("[data-testid^=gallery-template-]")).toHaveCount(8);
 await page.getByRole("radio",{name:"Online store"}).click();
 await expect(page).toHaveURL(/type=store/);
 await expect(page.locator("[data-testid^=gallery-template-]")).toHaveCount(1);
 await expect(page.getByTestId("gallery-template-atelier")).toBeVisible();
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/templates\?type=store/);
 await expect(page.locator("[data-testid^=gallery-template-]")).toHaveCount(1);
 await page.getByRole("link",{name:"EN — English",exact:true}).click();
 await page.getByRole("radio",{name:"All templates"}).click();
 await page.getByRole("searchbox",{name:"Search templates"}).fill("frame");
 await expect(page.locator("[data-testid^=gallery-template-]")).toHaveCount(1);
 await expect(page.getByTestId("gallery-template-frame")).toBeVisible();
 await page.getByRole("searchbox",{name:"Search templates"}).fill("nonexistent");
 await expect(page.getByText("No templates match your search.")).toBeVisible();
 await page.getByRole("button",{name:"Clear filters"}).first().click();
 await expect(page.locator("[data-testid^=gallery-template-]")).toHaveCount(8);
});
test("eight demos and their plan hand-offs",async({page})=>{
 for(const id of templateIds){
  await page.goto("/en/templates/"+id);
  await expect(page.getByTestId("template-demo")).toBeVisible();
  await expect(page.getByRole("link",{name:"Configure this template"})).toHaveAttribute("href",`/en/pricing?template=${id}&plan=${templatePlan(id)}#configure`);
  if(id!=="atelier"){
   await page.getByRole("group",{name:"Select an example"}).getByRole("button").nth(1).click();
   await expect(page.getByRole("group",{name:"Select an example"}).getByRole("button").nth(1)).toHaveAttribute("aria-pressed","true");
  } else await expect(page.getByTestId("demo-bag")).toContainText("0 items");
 }
});
test("studio sample selection, tablet and mobile previews and reset",async({page})=>{
 await page.goto("/en/templates/studio");
 await page.getByRole("button",{name:"Cut & beard"}).click();
 await page.getByRole("radio",{name:"16:30"}).check();
 await expect(page.getByRole("status")).toContainText("Cut & beard · 16:30");
 await page.getByRole("button",{name:"Tablet preview"}).click();
 await expect(page.getByTestId("template-device")).toHaveAttribute("data-device","tablet");
 await page.getByRole("button",{name:"Mobile preview"}).click();
 await expect(page.getByTestId("template-device")).toHaveAttribute("data-device","mobile");
 expect(await page.getByTestId("template-device").evaluate(el=>el.clientWidth)).toBeLessThanOrEqual(390);
 await page.getByRole("button",{name:"Reset demo"}).click();
 await expect(page.getByRole("status")).toContainText("Classic cut · 09:30");
 await expect(page.getByTestId("template-device")).toHaveAttribute("data-device","desktop");
});
test("atelier's demo bag and persistent template-to-pricing conversion",async({page})=>{
 await page.goto("/en/templates/atelier");
 const add=page.getByRole("button",{name:"Add Ceramic vessel"});
 await add.click();await add.click();
 await expect(page.getByTestId("demo-bag")).toContainText("€56");
 await page.getByRole("button",{name:"Remove Ceramic vessel"}).click();
 await expect(page.getByTestId("demo-bag")).toContainText("€28");
 await page.getByRole("link",{name:"Configure this template"}).click();
 await expect(page.getByTestId("selected-template")).toContainText("Atelier");
 await expect(page.getByTestId("config-plan")).toHaveValue("business");
 await page.getByTestId("config-plan").selectOption("essential");
 await expect(page.getByTestId("selected-template").locator("p")).toBeVisible();
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page.getByTestId("selected-template")).toContainText("Atelier");
 await expect(page.getByTestId("config-plan")).toHaveValue("essential");
 await page.getByRole("button",{name:"Reimposta la stima"}).click();
 await expect(page.getByTestId("selected-template")).toHaveCount(0);
});
test("all previews fit a narrow screen without horizontal overflow",async({page})=>{
 await page.setViewportSize({width:320,height:780});
 for(const id of templateIds){
  await page.goto("/it/templates/"+id);
  await page.getByRole("button",{name:"Anteprima mobile"}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id).toBeTruthy();
  expect(await page.getByTestId("template-device").evaluate(el=>el.scrollWidth<=el.clientWidth),id).toBeTruthy();
 }
});
test("gallery without JavaScript and localized invalid template",async({browser,request})=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL:"http://127.0.0.1:3100"});
 try{const page=await context.newPage();await page.goto("/en/templates");await expect(page.locator("[data-testid^=gallery-template-]")).toHaveCount(8);await expect(page.getByRole("searchbox")).toBeDisabled();await page.getByTestId("gallery-template-studio").getByRole("link",{name:"Preview Studio"}).last().click();await expect(page.getByTestId("template-demo")).toBeVisible();}finally{await context.close()}
 expect((await request.get("/en/templates/unknown")).status()).toBe(404);
 const response=await request.get("/templates/studio",{maxRedirects:0});
 expect(response.status()).toBe(307);expect(response.headers().location).toContain("/it/templates/studio");
});
