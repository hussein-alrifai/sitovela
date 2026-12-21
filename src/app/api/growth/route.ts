import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {boundedBytes,ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {growthEnabled,connectSettings} from "@/server/growth-settings";
import {growthRequest,parseGrowthWrite} from "@/config/growth";
import {storageServiceClient} from "@/server/builder-clients";
import {connectAccount,connectLink} from "@/server/stripe-connect-test";
import {uid} from "@/config/site-builder";
import {z} from "zod";
export const dynamic="force-dynamic";export const runtime="nodejs";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
const err=(code?:string)=>json({status:code==="42501"?"forbidden":code==="23514"||code==="23505"||code==="40001"?"conflict":"invalid"},code==="42501"?403:code==="23514"||code==="23505"||code==="40001"?409:400);
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!growthEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 try{
  const parsed=growthRequest.safeParse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBytes(request,26000))));if(!parsed.success)return json({status:"invalid"},400);
  const a=parsed.data,jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
  if(!await verifyBuilderUser(client))return json({status:"not_authenticated"},401);
  if(a.action==="read"){const r=await client.rpc("sitovela_growth_read",{w:a.workspace,m:a.module});return r.error?err(r.error.code):json({status:"ready",...r.data});}
  if(a.action==="write"){const v=parseGrowthWrite(a.module,a.operation,a.value);if(!v)return json({status:"invalid"},400);
   const r=await client.rpc("sitovela_growth_write",{w:a.workspace,m:a.module,op:a.operation,v});return r.error?err(r.error.code):uid.safeParse(r.data).success?json({status:"saved",id:r.data}):json({status:"unavailable"},503);}
  const settings=connectSettings();if(!settings)return json({status:"connect_disabled"},503);
  const r=await client.rpc("sitovela_merchant_prepare",{w:a.workspace});if(r.error)return err(r.error.code);
  const data=z.object({request:uid,account:z.string().regex(/^acct_[A-Za-z0-9_]+$/).nullable()}).safeParse(r.data);if(!data.success)return json({status:"unavailable"},503);
  if(a.accountAction==="refresh"&&!data.data.account)return json({status:"invalid"},400);
  const account=await connectAccount(settings.key,a.workspace,data.data.request,data.data.account);
  const record=await storageServiceClient(auth).rpc("sitovela_merchant_update",{w:a.workspace,r:data.data.request,account:account.id,details:account.details_submitted,charges:account.charges_enabled,payouts:account.payouts_enabled});
  if(record.error||record.data!==true)return json({status:"unavailable"},503);
  if(a.accountAction==="refresh")return json({status:"saved"});
  const back=auth.origin+"/"+a.locale+"/workspace/growth?workspace="+a.workspace+"&module=merchant";
  return json({status:"redirect",url:await connectLink(settings.key,account.id,back)});
 }catch{return json({status:"unavailable"},503)}
}
