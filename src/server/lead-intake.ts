import {createHmac,randomUUID} from "node:crypto";
import {leadSchema,leadSnapshot,type LeadInput} from "../config/leads";
import type {IntakeSettings} from "./lead-settings";

const maxBody=12000;
type Fetcher=typeof fetch;
type Result={status:"saved"|"duplicate";reference:string;notify:boolean}|{status:"limited"}|{status:"conflict"};
function json(body:Record<string,unknown>,status=200){return Response.json(body,{status,headers:{"Cache-Control":"no-store",...(status===429?{"Retry-After":"900"}:{})}})}
function hmac(key:string,value:string){return createHmac("sha256",key).update(value).digest("hex")}
async function readBody(request:Request){
 if(Number(request.headers.get("content-length"))>maxBody||!request.body)throw new Error("size");
 const reader=request.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let size=0,body="";
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBody){await reader.cancel();throw new Error("size")}body+=decoder.decode(value,{stream:true})}
  body+=decoder.decode();return JSON.parse(body);
 }finally{reader.releaseLock()}
}
function serviceHeaders(key:string){return {"content-type":"application/json","apikey":key,"authorization":"Bearer "+key}}
async function persist(input:LeadInput,settings:Extract<IntakeSettings,{mode:"live"}>,fetcher:Fetcher):Promise<Result>{
 const snapshot=leadSnapshot(input);
 const {requestId,locale,kind,name,email,business,phone,message,acknowledged}=input;
 // Only normalized estimate data is persisted, never raw URL params, IP or headers.
 const payload={locale,kind,name,email,business,phone,message,acknowledged,estimate:snapshot};
 const response=await fetcher(settings.dbUrl+"/rest/v1/rpc/sitovela_submit_lead",{
  method:"POST",headers:serviceHeaders(settings.dbKey),cache:"no-store",signal:AbortSignal.timeout(7000),
  body:JSON.stringify({p_request_id:requestId,p_reference:randomUUID(),p_fingerprint:hmac(settings.hashKey,JSON.stringify(payload)),p_email_key:hmac(settings.hashKey,input.email),p_payload:payload,p_notify:!!settings.notify})
 });
 if(!response.ok)throw new Error("storage");
 const result=await response.json() as Result;
 if(!result||!["saved","duplicate","limited","conflict"].includes(result.status))throw new Error("storage");
 if((result.status==="saved"||result.status==="duplicate")&&!/^[0-9a-f-]{36}$/.test(result.reference))throw new Error("storage");
 return result;
}
async function notifyFounder(input:LeadInput,ref:string,settings:Extract<IntakeSettings,{mode:"live"}>,fetcher:Fetcher){
 if(!settings.notify)return;
 let state="failed";
 try{
  const result=await fetcher("https://api.resend.com/emails",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+settings.notify.apiKey,"Idempotency-Key":"sitovela-lead/"+ref},
   body:JSON.stringify({from:settings.notify.from,to:[settings.notify.to],subject:"SitoConTe — new "+input.kind+" request",text:"A new "+input.kind+" request has been saved. Reference: "+ref+"\nOpen the restricted sitovela_lead_requests table in your Supabase dashboard to review the request. This email intentionally contains no contact details."}),signal:AbortSignal.timeout(5000),cache:"no-store"});
  if(result.ok)state="accepted";
 }catch{/* lead already stored; do not log personal data or provider response */}
 try{await fetcher(settings.dbUrl+"/rest/v1/sitovela_lead_requests?reference=eq."+encodeURIComponent(ref),{method:"PATCH",headers:{...serviceHeaders(settings.dbKey),Prefer:"return=minimal"},body:JSON.stringify({notification_state:state}),signal:AbortSignal.timeout(5000),cache:"no-store"})}catch{/* pending is visible for manual review */}
}
export async function handleLead(request:Request,settings:IntakeSettings,fetcher:Fetcher=fetch){
 if(settings.mode==="disabled")return json({status:"unavailable"},503);
 // Live intake must match the explicitly approved deployment origin. Demo is same-origin only.
 const origin=request.headers.get("origin");
 let allowed=false;
 if(settings.mode==="live")allowed=origin===settings.origin;
 else if(origin){
  try{
   const candidate=new URL(origin),target=new URL(request.url);
   // Next may normalize its internal URL to localhost; browser Origin must still match Host.
   // Host fallback is only for the non-persisting demo, never for live intake.
   allowed=origin===target.origin||(origin===candidate.origin&&["http:","https:"].includes(candidate.protocol)&&candidate.host===request.headers.get("host"));
  }catch{/* malformed Origin */}
 }
 if(!allowed||request.headers.get("sec-fetch-site")==="cross-site")return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 let body:unknown;
 try{body=await readBody(request)}catch{return json({status:"invalid"},400)}
 const parsed=leadSchema.safeParse(body);
 if(!parsed.success||parsed.data.website)return json({status:"invalid"},400);
 if(settings.mode==="demo")return json({status:"demo",reference:"DEMO-"+randomUUID().slice(0,8).toUpperCase()});
 try{
  const result=await persist(parsed.data,settings,fetcher);
  if(result.status==="limited")return json({status:"limited"},429);
  if(result.status==="conflict")return json({status:"conflict"},409);
  if(result.status==="saved"&&result.notify)await notifyFounder(parsed.data,result.reference,settings,fetcher);
  return json({status:"received",reference:result.reference},result.status==="saved"?201:200);
 }catch{return json({status:"unavailable"},503)}
}
