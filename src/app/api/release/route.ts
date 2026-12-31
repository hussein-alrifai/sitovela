import {cookies} from "next/headers";
import {readStrictJson} from "@/server/strict-json";
import {getAuthSettings} from "@/server/auth-settings";
import {releaseEnabled} from "@/server/release-settings";
import {browserDataClient} from "@/server/auth-clients";
import {ownOrigin,privateHeaders} from "@/server/builder-intake";
import {verifiedUser} from "@/server/auth-intake";
import {profileDisplay} from "@/config/auth";
import {releaseUserRequest,parseReleaseWrite} from "@/config/release";
export const runtime="nodejs";export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
const err=(code?:string)=>json({status:code==="42501"?"forbidden":code==="23514"||code==="23505"||code==="40001"?"conflict":code==="22023"?"invalid":"unavailable"},code==="42501"?403:code==="23514"||code==="23505"||code==="40001"?409:code==="22023"?400:503);
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!releaseEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 const body=await readStrictJson(request,15000);if(!body.ok)return json({status:"invalid"},body.status);
 try{
  const p=releaseUserRequest.safeParse(body.data);if(!p.success)return json({status:"invalid"},400);
  const a=p.data,jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
  const user=await client.auth.getUser();if(user.error||!verifiedUser(user.data.user))return json({status:"forbidden"},403);
  if(a.action==="read"){const r=await client.rpc("sitovela_release_self");return r.error?err(r.error.code):json({status:"ready",data:r.data})}
  if(a.action==="write"){const v=parseReleaseWrite(false,a.operation,a.value);if(!v)return json({status:"invalid"},400);const r=await client.rpc("sitovela_release_user_write",{op:a.operation,v});return r.error?err(r.error.code):json({status:"saved",id:r.data})}
  const r=a.action==="export"?await client.rpc("sitovela_release_export"):await client.rpc("sitovela_release_site_export",{w:a.workspace});if(r.error)return err(r.error.code);
  if(!r.data||typeof r.data!=="object")return json({status:"unavailable"},503);
  const result=a.action==="export"?{...r.data,profile:{name:profileDisplay(user.data.user.user_metadata?.full_name,100),business:profileDisplay(user.data.user.user_metadata?.business_name,120)}}:r.data;
  const exportBody=JSON.stringify(result,null,2);if(new TextEncoder().encode(exportBody).length>12000000)return json({status:"export_too_large"},413);
  return new Response(exportBody,{headers:{...privateHeaders,"Content-Type":"application/json; charset=utf-8","Content-Disposition":'attachment; filename="'+(a.action==="export"?"sitoconte-account.json":"sitoconte-site-content.json")+'"',"X-Content-Type-Options":"nosniff"}});
 }catch{return json({status:"unavailable"},503)}
}
