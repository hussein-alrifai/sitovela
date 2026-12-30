import {cookies} from "next/headers";
import {z} from "zod";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {boundedBytes,ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {operationsEnabled,stripeSettings} from "@/server/operations-settings";
import {opsRequest,parseOperation,operationsResponse} from "@/config/operations";
import {styledStarter,uid} from "@/config/site-builder";
import {storageServiceClient} from "@/server/builder-clients";
import {stripeCall,checkoutParams,checkoutResult,allowedStripeUrl} from "@/server/stripe-test";
export const dynamic="force-dynamic";export const runtime="nodejs";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
const error=(code?:string)=>json({status:code==="42501"?"forbidden":code==="23514"||code==="23505"||code==="40001"?"conflict":"invalid"},code==="42501"?403:code==="23514"||code==="23505"||code==="40001"?409:400);
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!operationsEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 try{
  const p=opsRequest.safeParse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBytes(request,16000))));if(!p.success)return json({status:"invalid"},400);
  const a=p.data,store=await cookies(),client=browserDataClient(auth,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
  if(!await verifyBuilderUser(client))return json({status:"not_authenticated"},401);
  if(a.action==="read"){
   const r=a.module==="billing"?await client.rpc("sitovela_sandbox_billing_read",{w:a.workspace}):await client.rpc("sitovela_operations_read",{w:a.workspace,m:a.module});
   if(r.error)return error(r.error.code);
   const v=operationsResponse.safeParse(r.data);return v.success&&v.data.module===a.module?json({status:"ready",...v.data}):json({status:"unavailable"},503);
  }
  if(a.action==="write"){
   const v=parseOperation(a.module,a.operation,a.value);if(!v)return json({status:"invalid"},400);
   const r=await client.rpc("sitovela_operations_write",{w:a.workspace,m:a.module,op:a.operation,v});if(r.error)return error(r.error.code);
   return uid.safeParse(r.data).success?json({status:"saved",id:r.data}):json({status:"unavailable"},503);
  }
  if(a.action==="starter"){
   const doc=styledStarter(a.template,a.name,a.locale,a.style);
   const r=await client.rpc("sitovela_create_starter",{p_workspace:a.workspace,p_request:a.request,p_name:a.name,p_locale:a.locale,p_document:doc});
   if(r.error)return error(r.error.code);return uid.safeParse(r.data).success?json({status:"website_created",id:r.data}):json({status:"unavailable"},503);
  }
  if(a.action==="aliases"){const r=await client.rpc("sitovela_site_alias_list",{w:a.workspace});return r.error?error(r.error.code):json({status:"ready",data:r.data})}
  if(a.action==="alias"){const r=await client.rpc("sitovela_site_alias_set",{s:a.site,a:a.alias});return r.error?error(r.error.code):json({status:"saved",id:a.site})}
  const stripe=stripeSettings();if(!stripe)return json({status:"billing_disabled"},503);
  if(a.action==="portal"){
   const r=await client.rpc("sitovela_billing_customer",{w:a.workspace});if(r.error)return error(r.error.code);
   if(typeof r.data!=="string"||!/^cus_[a-zA-Z0-9_]+$/.test(r.data))return json({status:"invalid"},400);
   const b=z.object({url:z.url()}).safeParse(await stripeCall(stripe.key,"billing_portal/sessions",new URLSearchParams({customer:r.data,return_url:auth.origin+"/"+a.locale+"/workspace/operations?workspace="+a.workspace+"&module=billing"})));
   const url=b.success?allowedStripeUrl(b.data.url,true):null;return url?json({status:"redirect",url}):json({status:"unavailable"},503);
  }
  const r=await client.rpc("sitovela_billing_prepare",{w:a.workspace,p_plan:a.plan,p_period:a.period});if(r.error)return error(r.error.code);
  const b=z.object({request:uid,customer:z.string().regex(/^cus_[a-zA-Z0-9_]+$/).nullable(),session:z.string().regex(/^cs_test_[a-zA-Z0-9_]+$/).nullable()}).safeParse(r.data);if(!b.success)return json({status:"unavailable"},503);
  const result=b.data.session?await stripeCall(stripe.key,"checkout/sessions/"+b.data.session):await stripeCall(stripe.key,"checkout/sessions",checkoutParams(auth.origin,a.workspace,b.data.request,a.plan,a.period,a.locale,b.data.customer),"sitovela-"+b.data.request);
  const session=checkoutResult.safeParse(result);if(!session.success)return json({status:"unavailable"},503);
  const url=allowedStripeUrl(session.data.url);if(!url)return json({status:"conflict"},409);
  const linked=await storageServiceClient(auth).rpc("sitovela_billing_link",{w:a.workspace,r:b.data.request,s:session.data.id});
  return !linked.error&&linked.data===true?json({status:"redirect",url}):json({status:"unavailable"},503);
 }catch{return json({status:"unavailable"},503)}
}
