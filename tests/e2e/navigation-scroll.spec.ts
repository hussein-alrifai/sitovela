import {expect,test} from "@playwright/test";

test("ordinary header and footer navigation starts at the top instead of jumping to the footer",async({page})=>{
 await page.setViewportSize({width:1440,height:850});
 await page.goto("/en");
 const nav=page.getByRole("navigation",{name:"Main navigation"});
 async function top(){
  // Check again after the router's layout and animation frame have settled.
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeLessThan(5);
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  expect(await page.evaluate(()=>window.scrollY)).toBeLessThan(5);
  await expect(page.locator("main h1").first()).toBeInViewport();
 }
 for(const [name,path] of [["About","about"],["Contact","contact"],["Pricing","pricing"],["Templates","templates"]]){
  await nav.getByRole("link",{name,exact:true}).click();
  await expect(page).toHaveURL(new RegExp("/en/"+path+"$"));
  await top();
 }
 await page.locator("footer").getByRole("link",{name:"About",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/about$/);
 await top();
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/about$/);
 await top();
 const itNav=page.getByRole("navigation",{name:"Navigazione principale"});
 await itNav.locator('a[href="/it/pricing"]').click();
 await expect(page).toHaveURL(/\/it\/pricing$/);
 await top();
});

test("in-page anchors and cross-page configurator links retain scroll targets",async({page})=>{
 await page.setViewportSize({width:1440,height:850});
 await page.goto("/en");
 await page.locator('main a[href="#how-it-works"]').first().click();
 await expect(page).toHaveURL(/#how-it-works$/);
 await expect(page.locator("#how-it-works")).toBeInViewport();
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(100);
 await page.goto("/en/solutions/retail");
 await page.locator('main a[href*="#configure"]').first().click();
 await expect(page).toHaveURL(/\/en\/pricing\?.*#configure$/);
 await expect(page.locator("#configure")).toBeInViewport();
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(100);
});
