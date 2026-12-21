import {test,expect} from "@playwright/test";
test("Release and QA centres is disabled by default; preview headers remain",async({request})=>{
 for(const path of ["/en/account/privacy","/it/admin/release","/en/admin/qa"]){const r=await request.get(path);expect(r.status()).toBe(404);expect(r.headers()["x-robots-tag"]).toContain("noindex");expect(r.headers()["content-security-policy"]).toContain("frame-ancestors 'none'")}
 for(const path of ["/api/release","/api/release-admin","/api/qa"]){const r=await request.post(path,{data:{action:"read"}});expect(r.status()).toBe(503);expect(r.headers()["cache-control"]).toContain("no-store")}
});

test("selected public routes have usable mobile layout, serious and critical axe checks and local navigation budget",async({page})=>{
 const {default:AxeBuilder}=await import("@axe-core/playwright");
 await page.setViewportSize({width:390,height:844});
 for(const route of ["/en","/it/pricing"]){
  const response=await page.goto(route);expect(response?.ok()).toBeTruthy();await page.waitForLoadState("load");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  const timings=await page.evaluate(()=>{const t=performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;const all=performance.getEntriesByType("resource") as PerformanceResourceTiming[];return {domContentLoaded:t.domContentLoadedEventEnd,load:t.loadEventEnd,jsTransfer:all.filter(r=>r.name.includes("/_next/static/")&&r.name.split("?")[0].endsWith(".js")).reduce((a,r)=>a+r.transferSize,0)}});
  console.log("Local performance",route,JSON.stringify(timings));expect(timings.domContentLoaded).toBeLessThan(10000);expect(timings.jsTransfer).toBeLessThan(2000000);
  const a=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();const violations=a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));await test.info().attach("audit-"+route,{body:JSON.stringify({route,timings,violations},null,2),contentType:"application/json"});console.log("Public axe",route,JSON.stringify(violations));expect(violations.filter(v=>["critical","serious"].includes(v.impact??""))).toEqual([]);
 }
});
