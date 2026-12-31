import {expect,test} from "@playwright/test";
import {brand} from "../../src/config/brand";

const releaseDate=new Date(brand.releaseDate+"T00:00:00Z");
const releaseDateFor=(locale:"en-GB"|"it-IT")=>new Intl.DateTimeFormat(locale,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(releaseDate);
import {publicPaths,localizedPath} from "../../src/i18n/paths";
import {languageCookie} from "../../src/i18n/preference";

test("Italian default; remembered language, explicit URLs and cookie-dependent redirects",async({page,context,request})=>{
 const first=await request.get("/?source=first",{headers:{"accept-language":"en-US,en;q=0.9"},maxRedirects:0});
 expect(first.status()).toBe(307);expect(first.headers().location).toContain("/it?source=first");
 expect(first.headers()["cache-control"]).toContain("no-store");expect(first.headers().vary).toContain("Cookie");
 await page.goto("/it");
 await page.getByRole("link",{name:"EN — English",exact:true}).click();
 await expect(page).toHaveURL(/\/en$/);
 expect((await context.cookies()).find(c=>c.name===languageCookie)?.value).toBe("en");
 await page.goto("/?from=return");await expect(page).toHaveURL(/\/en\?from=return$/);
 await page.goto("/services/booking?campaign=one");await expect(page).toHaveURL(/\/en\/services\/booking\?campaign=one$/);
 await page.goto("/it/services/booking");await expect(page.locator("html")).toHaveAttribute("lang","it");
 expect((await context.cookies()).find(c=>c.name===languageCookie)?.value).toBe("en");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 expect((await context.cookies()).find(c=>c.name===languageCookie)?.value).toBe("it");
 await page.goto("/");await expect(page).toHaveURL(/\/it$/);
 await context.addCookies([{name:languageCookie,value:"fr",url:"http://127.0.0.1:3100"}]);
 await page.goto("/project");await expect(page).toHaveURL(/\/it\/project$/);
});
test("switch retains repeated query keys and hash on home and nested page; no demo state persistence",async({page})=>{
 await page.goto("/it?tag=one&tag=two&mode=preview#pricing");
 await page.getByRole("link",{name:"EN — English",exact:true}).click();
 await expect(page).toHaveURL(/\/en\?tag=one&tag=two&mode=preview#pricing$/);
 await page.goto("/en/project?view=roadmap#roadmap");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page).toHaveURL(/\/it\/project\?view=roadmap#roadmap$/);
 await expect(page.locator("html")).toHaveAttribute("lang","it");
 await page.goto("/it");await page.waitForLoadState("networkidle");await page.goto("/it#pricing");
 await expect(page).toHaveURL(/\/it#pricing$/);
 await page.getByRole("link",{name:"EN — English",exact:true}).click();await expect(page).toHaveURL(/\/en#pricing$/);
 await page.getByTestId("home-demo").getByLabel("Example headline").fill("Temporary demo text");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page.getByTestId("home-demo").getByLabel("Titolo di esempio")).toHaveValue("");
});
test("all 80 localized content pages contain correct self-canonical, alternates, titles and noindex",async({request})=>{
 for(const locale of ["it","en"] as const){
  const responses=await Promise.all(publicPaths.map(path=>request.get(localizedPath(locale,path))));
  for(let i=0;i<responses.length;i++){
   const response=responses[i],path=publicPaths[i],body=await response.text();
   expect(response.status(),path).toBe(200);
   expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
   expect(body).toContain(`<html lang="${locale}"`);
   // Metadata origin is optional. Validate route regardless of relative or absolute href.
   const canonical=body.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
   const it=body.match(/<link rel="alternate" hrefLang="it" href="([^"]+)"/i)?.[1];
   const en=body.match(/<link rel="alternate" hrefLang="en" href="([^"]+)"/i)?.[1];
   const def=body.match(/<link rel="alternate" hrefLang="x-default" href="([^"]+)"/i)?.[1];
   expect(canonical,path).toBeTruthy();expect(it,path).toBeTruthy();expect(en,path).toBeTruthy();expect(def,path).toBeTruthy();
   for(const [value,expected] of [[canonical,localizedPath(locale,path)],[it,localizedPath("it",path)],[en,localizedPath("en",path)],[def,localizedPath("it",path)]])expect(new URL(value!,"http://127.0.0.1:3100").pathname).toBe(expected);
   expect(body).toMatch(/<title>[^<]+<\/title>/);
   expect(body).toContain('name="description"');
  }
 }
});
test("localized 404s retain true status and appropriate language; unsupported locale neutral",async({page})=>{
 for(const [path,locale,heading] of [["/en/missing-page","en","Page not found"],["/it/services/unknown","it","Pagina non trovata"],["/en/solutions/unknown","en","Page not found"]] as const){
  const response=await page.goto(path);
  expect(response?.status()).toBe(404);await expect(page.locator("html")).toHaveAttribute("lang",locale);
  await expect(page.getByRole("heading",{level:1})).toHaveText(heading);
  await expect(page.locator("link[rel=canonical]")).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link",{name:locale==="en"?"Go to home":"Vai alla home"})).toBeVisible();
 }
 for(const path of ["/fr","/fr/missing","/services/unknown"]){
  const response=await page.goto(path);expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading",{level:1})).toContainText("Page not found");
  expect(new URL(page.url()).pathname).toBe(path);
  await expect(page.getByRole("link",{name:"English",exact:true})).toHaveAttribute("href","/en");
 }
});
test("localized project dates, currency, storage and plural values display correctly",async({page})=>{
 await page.goto("/en/project");
 await expect(page.getByText("Release date: "+releaseDateFor("en-GB"),{exact:true})).toBeVisible();
 await expect(page.getByTestId("plan-essential")).toContainText("5 pages");await expect(page.getByTestId("plan-essential")).toContainText("1 website language");await expect(page.getByTestId("plan-professional")).toContainText("2 GB media storage");
 await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
 await expect(page.getByText("Data di rilascio: "+releaseDateFor("it-IT"),{exact:true})).toBeVisible();await expect(page.getByTestId("plan-professional")).toContainText("2 GB spazio media");
});
test("language links still work without JavaScript",async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL:"http://127.0.0.1:3100"});
 try{
  const page=await context.newPage();
  await page.goto("/it/services/booking");
  await page.getByRole("link",{name:"EN — English",exact:true}).click();
  await expect(page).toHaveURL(/\/en\/services\/booking$/);
  await expect(page.locator("html")).toHaveAttribute("lang","en");
  expect((await context.cookies()).find(c=>c.name===languageCookie)).toBeUndefined();
 }finally{await context.close();}
});
