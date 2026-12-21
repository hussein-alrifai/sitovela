/** Read-only, bounded GET checks for a deployment you own. No auth, checkout, booking or mutation requests. */
import {writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
export function parseOrigin(value){
 const u=new URL(value);
 if(u.username||u.password||u.pathname!=="/"||u.search||u.hash)throw Error("Provide an origin only, without path, credentials or query.");
 if(u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname)))throw Error("Use HTTPS, or localhost HTTP.");
 return u.origin;
}
const version="0.60";
const templates=["studio","tavola","frame","forma","atelier","terra","forge","pulse"];
const isRedirect=s=>[301,302,303,307,308].includes(s);
async function bodyText(r){
 if(!r.body)return "";
 const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,out="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2000000){await reader.cancel();throw Error("Response too large")}out+=decoder.decode(value,{stream:true})}return out+decoder.decode()}finally{reader.releaseLock()}
}
function headerCheck(r){const h=r.headers;return h.get("x-robots-tag")?.includes("noindex")&&h.get("content-security-policy")?.includes("frame-ancestors 'none'")&&h.get("x-content-type-options")==="nosniff"}
function redirectTo(r,origin,path){
 try{const loc=new URL(r.headers.get("location")??"",origin);return isRedirect(r.status)&&loc.origin===origin&&loc.pathname===path}catch{return false}
}
export async function runSmoke({origin,bypass,fetcher=fetch}){
 origin=parseOrigin(origin);
 // Token is only sent to explicitly selected HTTPS origin, never to redirects or any other URL.
 if(bypass&&!origin.startsWith("https://"))throw Error("A protection bypass token may only be used with HTTPS.");
 const results=[];
 async function check(path,inspect){
  const start=performance.now();
  try{
   const r=await fetcher(origin+path,{method:"GET",redirect:"manual",headers:{Accept:path.startsWith("/api/")?"application/json":"text/html,text/plain;q=0.9",...(bypass?{"x-vercel-protection-bypass":bypass}:{})},signal:AbortSignal.timeout(12000),cache:"no-store"});
   const findings=await inspect(r);const reason=Array.isArray(findings)?findings.join("; "):findings;
   results.push({path,outcome:reason?"fail":"pass",status:r.status,duration_ms:Math.round(performance.now()-start),...(reason?{reason}:{})});
   if(r.body&&!r.bodyUsed)await r.body.cancel().catch(()=>{});
  }catch{results.push({path,outcome:"fail",status:null,duration_ms:Math.round(performance.now()-start),reason:"Network error, timeout or unreadable response; check protected deployment access."})}
 }
 let protectedAccess=false;
 await check("/api/health",async r=>{
  if([401,403].includes(r.status)||isRedirect(r.status)||r.headers.get("x-vercel-mitigated")){protectedAccess=true;return "Access challenge or redirect; use signed-in browser or authorized automation bypass."}
  if(!r.ok||!r.headers.get("content-type")?.includes("application/json"))return "Expected successful JSON health response";
  let data;try{data=JSON.parse(await bodyText(r))}catch{return "Invalid JSON health response"}
  return [data?.status!=="ok"?"Unexpected health status":"",data?.version!==version?"Expected version "+version:"",data?.commercialLaunch!==false?"Commercial launch must remain false":"",!r.headers.get("cache-control")?.includes("no-store")?"Missing no-store":"",!headerCheck(r)?"Missing preview/security headers":""].filter(Boolean);
 });
 if(protectedAccess){results[0].outcome="blocked";return {origin,version,checked_at:new Date().toISOString(),read_only:true,protection_bypassed:!!bypass,results,summary:{passed:0,failed:0,blocked:1}}}
 if(results[0].outcome==="fail")return {origin,version,checked_at:new Date().toISOString(),read_only:true,protection_bypassed:!!bypass,results,summary:{passed:0,failed:1,blocked:0}};
 await check("/",r=>redirectTo(r,origin,"/it")?"":"Expected same-origin Italian default redirect");
 for(const locale of ["it","en"]){
  const pages=["","/services","/solutions","/how-it-works","/about","/pricing","/templates","/contact","/login","/register","/project","/privacy","/terms","/cookies",...templates.map(x=>"/templates/"+x)];
  for(const p of pages){
   await check("/"+locale+p,async r=>{
    if(r.status!==200)return "Expected HTTP 200";
    const text=await bodyText(r);
    return [!headerCheck(r)?"Missing preview/security headers":"",!new RegExp("<html[^>]+lang=[\"']"+locale+"[\"']","i").test(text)?"Wrong or missing document language":""].filter(Boolean)
   });
  }
  await check("/"+locale+"/__sv60_missing_page",r=>r.status===404&&headerCheck(r)?"":"Expected localized 404 and preview headers");
  await check("/"+locale+"/account",r=>redirectTo(r,origin,"/"+locale+"/login")&&r.headers.get("cache-control")?.includes("no-store")?"":"Expected signed-out private redirect with no-store");
  await check("/"+locale+"/admin/qa",r=>(r.status===404||redirectTo(r,origin,"/"+locale+"/admin"))&&r.headers.get("cache-control")?.includes("no-store")?"":"Expected denial or redirect of signed-out QA");
 }
 await check("/robots.txt",async r=>r.status===200&&(await bodyText(r)).includes("Disallow: /")?"":"Expected preview crawler exclusion");
 const summary={passed:results.filter(x=>x.outcome==="pass").length,failed:results.filter(x=>x.outcome==="fail").length,blocked:results.filter(x=>x.outcome==="blocked").length};
 return {origin,version,checked_at:new Date().toISOString(),read_only:true,protection_bypassed:!!bypass,results,summary};
}
async function main(){
 const args=process.argv.slice(2);
 if(args.length!==1&&!(args.length===3&&args[1]==="--report"))throw Error("Usage: npm run smoke -- https://your-deployment.example [--report smoke-report.json]");
 const origin=parseOrigin(args[0]),report=await runSmoke({origin,bypass:process.env.VERCEL_AUTOMATION_BYPASS_SECRET||undefined});
 for(const r of report.results)console.log(r.outcome.toUpperCase(),r.path,r.status??"-",r.duration_ms+"ms",r.reason??"");
 console.log(JSON.stringify(report.summary));
 if(args[2]){await writeFile(args[2],JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});console.log("Report written.")} // never overwrite
 process.exitCode=report.summary.failed||report.summary.blocked?1:0;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{console.error(e.message);process.exitCode=1});
