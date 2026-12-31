import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {operationsEnabled} from "@/server/operations-settings";
import {enquiryEnabled} from "@/server/enquiry-settings";
import {browserDataClient} from "@/server/auth-clients";
import {storageServiceClient} from "@/server/builder-clients";
import {ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {readStrictJson} from "@/server/strict-json";
import {enquiryRequest,enquiryData} from "@/config/enquiries";
import {uid} from "@/config/site-builder";
export const dynamic="force-dynamic";export const runtime="nodejs";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
const fail=(code?:string)=>json({status:code==="42501"?"forbidden":code==="22023"?"invalid":["23505","23514","40001"].includes(code??"")?"conflict":"unavailable"},code==="42501"?403:code==="22023"?400:["23505","23514","40001"].includes(code??"")?409:503);
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!operationsEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 const body=await readStrictJson(request,6000);if(!body.ok)return json({status:"invalid"},body.status);
 const parsed=enquiryRequest.safeParse(body.data);if(!parsed.success)return json({status:"invalid"},400);
 const a=parsed.data;
 try{
  if(a.action==="submit"){
   if(!enquiryEnabled(auth))return json({status:"disabled"},503);
   const r=await storageServiceClient(auth).rpc("sitovela_enquiry_submit",{s:a.site,r:a.request,a:a.alias,e:a.email,m:a.message});
   return r.error?fail(r.error.code):uid.safeParse(r.data).success?json({status:"submitted"}):fail();
  }
  const store=await cookies(),client=browserDataClient(auth,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
  if(!await verifyBuilderUser(client))return json({status:"not_authenticated"},401);
  if(a.action==="read"){
   const r=await client.rpc("sitovela_enquiry_read",{w:a.workspace}),v=enquiryData.safeParse(r.data);
   return r.error?fail(r.error.code):v.success?json({status:"ready",data:v.data,publicEnabled:enquiryEnabled(auth)}):fail();
  }
  const r=a.action==="setting"?await client.rpc("sitovela_enquiry_setting",{w:a.workspace,s:a.site,onoff:a.enabled}):await client.rpc("sitovela_enquiry_resolve",{w:a.workspace,i:a.id,next_state:a.next});
  return r.error?fail(r.error.code):json({status:"saved"});
 }catch{return fail()}
}
