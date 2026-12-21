import {test} from "node:test";
import assert from "node:assert/strict";
import {parseOrigin,runSmoke} from "../scripts/smoke.mjs";
const origin="https://sitovela.example",headers={"x-robots-tag":"noindex, nofollow","content-security-policy":"frame-ancestors 'none'","x-content-type-options":"nosniff","cache-control":"private, no-store"};
const page=(status,text,extra={})=>new Response(text,{status,headers:{...headers,...extra}});
function mock(path,options){
 assert.equal(options.method,"GET");assert.equal(options.redirect,"manual");
 if(path==="/api/health")return page(200,JSON.stringify({status:"ok",version:"0.60",commercialLaunch:false}),{"content-type":"application/json"});
 if(path==="/")return page(307,"",{location:origin+"/it"});
 if(path==="/robots.txt")return page(200,"Disallow: /");
 const lang=path.slice(1,3);
 if(path.endsWith("/account"))return page(307,"",{location:origin+"/"+lang+"/login?reason=account"});
 if(path.endsWith("/admin/qa"))return page(307,"",{location:origin+"/"+lang+"/admin"});
 return page(path.includes("__sv60_missing_page")?404:200,'<html lang="'+lang+'"></html>');
}
test("Origin parsing excludes path, secrets, query and non-loopback HTTP",()=>{
 assert.equal(parseOrigin("https://a.example/"),"https://a.example");
 for(const u of ["http://a.example","https://u:p@a.example","https://a.example/a","https://a.example/?secret=1"])assert.throws(()=>parseOrigin(u));
});
test("Read only fixed same-origin routes and safe summary",async()=>{
 const called=[];const report=await runSmoke({origin,bypass:"fictional-token",fetcher:async(url,options)=>{assert.equal(new URL(url).origin,origin);assert.equal(options.headers["x-vercel-protection-bypass"],"fictional-token");const path=new URL(url).pathname;called.push(path);return mock(path,options)}});
 assert.equal(report.summary.failed,0);assert.equal(report.summary.blocked,0);assert.equal(report.summary.passed,53);assert.equal(called.length,53);assert(!JSON.stringify(report).includes("fictional-token"));
});
test("Protection or wrong build stops early without following redirects",async()=>{
 let called=0;const r=await runSmoke({origin,fetcher:async()=>{called++;return page(302,"",{location:"https://identity.example/login"})}});assert.equal(called,1);assert.equal(r.summary.blocked,1);
 const wrong=await runSmoke({origin,fetcher:async()=>page(200,JSON.stringify({status:"ok",version:"0.52",commercialLaunch:false}),{"content-type":"application/json"})});assert.equal(wrong.summary.failed,1);
});
test("Reject bypass on loopback HTTP",async()=>assert.rejects(runSmoke({origin:"http://localhost:3000",bypass:"token"})));
