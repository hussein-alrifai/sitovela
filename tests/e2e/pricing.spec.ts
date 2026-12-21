import {expect,test} from "@playwright/test";

test("dedicated pricing route, default estimate and exact plan comparison",async({page})=>{
 await page.goto("/en");
 await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Pricing",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/pricing$/);
 await expect(page.getByTestId("pricing-plan-essential")).toContainText("€19");
 await expect(page.getByTestId("pricing-plan-professional")).toContainText("€39");
 await expect(page.getByTestId("pricing-plan-business")).toContainText("€69");
 await expect(page.getByTestId("estimate-monthly")).toContainText("€19");
 await expect(page.getByTestId("estimate-first-year")).toContainText("€228");
 await expect(page.getByTestId("plan-comparison").getByRole("row",{name:/^E-commerce, inventory and discounts/})).toContainText("Not includedNot includedIncluded");
 await expect(page.getByTestId("extra-language").getByRole("button")).toBeDisabled();
 await page.getByRole("radio",{name:"Annual",exact:true}).click();
 await expect(page.getByTestId("pricing-plan-professional")).toContainText("€390");
 await expect(page.getByTestId("estimate-annual")).toContainText("€190");
 await expect(page.getByTestId("estimate-monthly")).toContainText("€0");
});
test("annual managed config, add-on quantities, itemized totals, quote and locale persistence",async({page})=>{
 await page.goto("/en/pricing?plan=professional&billing=annual&creation=managed");
 await page.getByTestId("extra-page").getByRole("combobox").selectOption("2");
 await page.getByTestId("extra-language").getByRole("button").click();
 await page.getByTestId("extra-storage").getByRole("combobox").selectOption("2");
 await page.getByTestId("extra-team").getByRole("combobox").selectOption("1");
 await page.getByTestId("extra-content").getByRole("button").click();
 await page.getByTestId("extra-custom").getByRole("button").click();
 await expect(page.getByTestId("estimate-annual")).toContainText("€390");
 await expect(page.getByTestId("estimate-monthly")).toContainText("€64");
 await expect(page.getByTestId("estimate-once")).toContainText("€436");
 await expect(page.getByTestId("estimate-first-year")).toContainText("€1,594");
 await expect(page.getByTestId("estimate-storage")).toContainText("12 GB");
 await expect(page.getByTestId("estimate-team")).toContainText("4 team members");
 await expect(page.getByTestId("quote-notice")).toBeVisible();
 await page.reload();await expect(page.getByTestId("estimate-first-year")).toContainText("€1,594");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/pricing\?/);
 await expect(page.getByTestId("estimate-first-year")).toContainText("1594");
 await expect(page.getByTestId("extra-storage").getByRole("combobox")).toHaveValue("2");
 await page.getByRole("button",{name:"Reimposta la stima"}).click();
 await expect(page.getByTestId("estimate-first-year")).toContainText("228");
 await expect(page).toHaveURL(/\/it\/pricing$/);
});
test("downgrade clamps labour and validates malformed URL; no account or checkout",async({page})=>{
 await page.goto("/en/pricing?plan=business&x-page=29&x-language=4&x-storage=20&x-team=1&creation=managed&junk=1");
 await expect(page.getByTestId("extra-page").getByRole("combobox")).toHaveValue("29");
 await expect(page.getByTestId("extra-language").getByRole("combobox")).toHaveValue("4");
 await expect(page.getByTestId("extra-storage").getByRole("combobox")).toHaveValue("10");
 await page.getByTestId("config-plan").selectOption("essential");
 await expect(page.getByTestId("extra-page").getByRole("combobox")).toHaveValue("4");
 await expect(page.getByTestId("extra-language").getByRole("button")).toBeDisabled();
 expect(new URL(page.url()).searchParams.get("x-language")).toBeNull();
 expect(new URL(page.url()).searchParams.get("junk")).toBe("1");
 await expect(page.getByRole("button",{name:/pay|checkout|purchase/i})).toHaveCount(0);
});
test("share link contains only configuration fields; repeated query and locale are preserved",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 await page.goto("/en/pricing?plan=business&x-logo=1&campaign=one&campaign=two");
 await page.getByRole("button",{name:"Copy estimate link"}).click();
 await expect(page.getByRole("status")).toContainText("Estimate link copied");
 const url=new URL(await page.evaluate(()=>navigator.clipboard.readText()));
 expect(url.pathname).toBe("/en/pricing");expect(url.hash).toBe("#configure");
 expect(url.searchParams.get("campaign")).toBeNull();expect(url.searchParams.get("plan")).toBe("business");expect(url.searchParams.get("x-logo")).toBe("1");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 expect(new URL(page.url()).searchParams.getAll("campaign")).toEqual(["one","two"]);
});
test("pricing mobile layout, keyboard focus, comparison scroll and localized FAQ",async({page})=>{
 await page.setViewportSize({width:320,height:780});await page.goto("/it/pricing");
 await expect(page.getByRole("heading",{level:1})).toContainText("Il sito giusto");
 await page.getByRole("radio",{name:"Annuale",exact:true}).focus();await page.keyboard.press("Space");
 await expect(page.getByTestId("estimate-annual")).toContainText("190");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const table=page.getByRole("region",{name:"Tutti i piani a confronto"});expect(await table.evaluate(el=>el.scrollWidth>el.clientWidth)).toBeTruthy();
 await page.getByText("Il dominio è incluso?",{exact:true}).click();
 await expect(page.getByText("Collegamento dominio e SSL sono inclusi",{exact:false})).toBeVisible();
 await page.getByRole("combobox",{name:"Aspetto"}).selectOption("dark");
 await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test("static pricing and plan comparison remain readable without JavaScript",async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL:"http://127.0.0.1:3100"});
 try{const page=await context.newPage();await page.goto("/en/pricing");
 await expect(page.getByTestId("pricing-plan-essential")).toContainText("€19");
 await expect(page.getByTestId("plan-comparison")).toBeVisible();
 await expect(page.getByRole("button",{name:"Select Essential"})).toBeDisabled();
 await expect(page.getByText("Enable JavaScript to change the estimate",{exact:false})).toBeVisible();
 }finally{await context.close();}
});
