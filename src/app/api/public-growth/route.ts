import {getAuthSettings} from "@/server/auth-settings";
import {boundedBytes,ownOrigin,privateHeaders} from "@/server/builder-intake";
import {checkoutEnabled,analyticsEnabled} from "@/server/growth-settings";
import {publicGrowthRequest,quoteSchema} from "@/config/growth";
import {storageServiceClient} from "@/server/builder-clients";
import {uid} from "@/config/site-builder";
import {z} from "zod";
export const runtime="nodejs";export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!checkoutEnabled(auth)&&!analyticsEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 try{
  const p=publicGrowthRequest.safeParse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBytes(request,8000))));if(!p.success)return json({status:"invalid"},400);
  const a=p.data;if(a.action==="view"? !analyticsEnabled(auth):!checkoutEnabled(auth))return json({status:"disabled"},503);
  const db=storageServiceClient(auth);
  if(a.action==="view"){const r=await db.rpc("sitovela_growth_view",{s:a.site});return json({status:!r.error&&r.data===true?"counted":"not_counted"},r.error?503:200)}
  const r=a.action==="quote"?await db.rpc("sitovela_store_quote",{s:a.site,items:a.items,code:a.code}):await db.rpc("sitovela_store_submit",{s:a.site,r:a.request,items:a.items,code:a.code,alias:a.alias,fulfillment:a.fulfillment,expected_total:a.expected_total});
  if(r.error)return json({status:r.error.code==="42501"?"disabled":"conflict"},r.error.code==="42501"?403:409);
  if(a.action==="quote"){const q=quoteSchema.safeParse(r.data);return q.success?json({status:"quoted",quote:q.data}):json({status:"unavailable"},503)}
  const result=z.object({id:uid,total_cents:z.number().int().nonnegative(),test:z.literal(true)}).strict().safeParse(r.data);
  return result.success?json({status:"submitted",...result.data}):json({status:"unavailable"},503);
 }catch{return json({status:"unavailable"},503)}
}
