import {expect,test} from "@playwright/test";
import {serviceIds,solutionIds} from "../../src/config/public";
test("desktop disclosure menus support keyboard navigation, Escape, outside click, localized route",async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto("/en");
 const nav=page.getByRole("navigation",{name:"Main navigation"});
 const services=nav.getByRole("button",{name:"Services",exact:true});
 await services.focus();await page.keyboard.press("Enter");
 await expect(services).toHaveAttribute("aria-expanded","true");
 await expect(nav.getByRole("link",{name:"All services"})).toBeVisible();
 await page.keyboard.press("Tab");
 await expect(nav.getByRole("link",{name:"All services"})).toBeFocused();
 await page.keyboard.press("Escape");await expect(services).toBeFocused();await expect(services).toHaveAttribute("aria-expanded","false");
 await services.click();await page.locator("main h1").click();await expect(services).toHaveAttribute("aria-expanded","false");
 await services.click();await nav.getByRole("link",{name:"Booking Manage appointments"}).click();
 await expect(page).toHaveURL(/\/en\/services\/booking$/);
 await expect(page.getByRole("heading",{level:1})).toContainText("Make time work");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/services\/booking$/);
 await expect(page.getByRole("heading",{level:1})).toContainText("Fai lavorare il tempo");
 await expect(page).toHaveTitle(/Prenotazioni/);
});
test("mobile menu, nested solution links, theme switch, and localized pricing route",async({page})=>{
 await page.setViewportSize({width:320,height:780});
 await page.goto("/it");
 const nav=page.getByRole("navigation",{name:"Navigazione principale"});
 const hamburger=page.getByRole("button",{name:"Apri navigazione"});
 await expect(nav).toBeHidden();await hamburger.click();await expect(nav).toBeVisible();
 const solutions=nav.getByRole("button",{name:"Soluzioni",exact:true});await solutions.click();
 await expect(nav.getByRole("link",{name:"Tutte le soluzioni per settore"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.keyboard.press("Escape");await expect(solutions).toBeFocused();
 await page.keyboard.press("Escape");await expect(nav).toBeHidden();await expect(hamburger).toBeFocused();
 await hamburger.click();await solutions.click();await nav.getByRole("link",{name:"Negozi locali",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/solutions\/retail$/);await expect(nav).toBeHidden();
 await expect(page.getByRole("heading",{level:1})).toContainText("Porta il tuo negozio");
 await page.getByRole("combobox",{name:"Aspetto"}).selectOption("light");await expect(page.locator("html")).toHaveAttribute("data-theme","light");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole("main").getByRole("link",{name:"Confronta i prezzi previsti",exact:true}).first().click();
 await expect(page).toHaveURL(/\/it\/pricing\?plan=business#configure$/);await expect(page.getByTestId("pricing-plan-business")).toContainText("69");
});
test("every new route is served in both locales with preview indexing controls",async({request})=>{
 const paths=["/services","/solutions","/how-it-works","/about",...serviceIds.map(id=>"/services/"+id),...solutionIds.map(id=>"/solutions/"+id)];
 for(const locale of ["it","en"]){
  const responses=await Promise.all(paths.map(path=>request.get("/"+locale+path)));
  for(const response of responses){expect(response.status(),response.url()).toBe(200);expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");}
  expect((await request.get("/"+locale+"/services/no-such-service")).status()).toBe(404);
  expect((await request.get("/"+locale+"/solutions/unknown")).status()).toBe(404);
 }
 const asset=await request.get("/images/industry-concepts.webp");expect(asset.ok()).toBeTruthy();expect(asset.headers()["content-type"]).toContain("image/webp");
});
test("service and industry indexes, breadcrumbs and related links are meaningful",async({page})=>{
 await page.goto("/en/services");await expect(page.locator("main .public-service-card")).toHaveCount(6);
 await page.getByRole("main").getByRole("link",{name:"Explore Commerce",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/services\/commerce$/);
 await expect(page.locator("main .service-plan")).toHaveCount(1);await expect(page.locator("main .service-plan")).toContainText("€69");
 await page.getByRole("navigation",{name:"Breadcrumb"}).getByRole("link",{name:"Services"}).click();await expect(page).toHaveURL(/\/en\/services$/);
 await page.goto("/en/solutions");await expect(page.locator("main .public-solution-card")).toHaveCount(8);
 await page.getByRole("main").getByRole("link",{name:"Explore Hospitality & rentals",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/solutions\/hospitality$/);
 await expect(page.locator(".solution-fit-plan")).toContainText("€19");
 await expect(page.locator(".solution-fit-plan")).toContainText("not a hotel channel manager");
 await page.getByRole("main").getByRole("link",{name:"Explore Hosting & care",exact:true}).click();await expect(page).toHaveURL(/\/en\/services\/care$/);
});
test("public journey, about and footer navigation are reachable",async({page})=>{
 await page.goto("/en/how-it-works");await expect(page.locator(".journey-list li")).toHaveCount(7);
 const q=page.getByText("Can I use a domain I already own?",{exact:true});await q.focus();await page.keyboard.press("Enter");await expect(page.getByText("Domain connection is planned for all plans",{exact:false})).toBeVisible();
 await page.getByRole("navigation",{name:"Explore SitoConTe"}).getByRole("link",{name:"About",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/about$/);await expect(page.getByRole("heading",{name:"Founder-led development"})).toBeVisible();
 await page.getByRole("navigation",{name:"Explore SitoConTe"}).getByRole("link",{name:"Design system",exact:true}).click();
 await expect(page).toHaveURL(/\/en\/design$/);
});
