import {cookies} from "next/headers";
import {readStrictJson} from "@/server/strict-json";
import {getAuthSettings} from "@/server/auth-settings";
import {releaseEnabled} from "@/server/release-settings";
import {adminEnabled} from "@/server/admin-intake";
import {browserDataClient} from "@/server/auth-clients";
import {ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {releaseAdminRequest,parseReleaseWrite} from "@/config/release";
export const runtime="nodejs";export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!releaseEnabled(auth)||!adminEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 const body=await readStrictJson(request,15000);if(!body.ok)return json({status:"invalid"},body.status);
 try{const p=releaseAdminRequest.safeParse(body.data);if(!p.success)return json({status:"invalid"},400);
 const a=p.data,jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
 if(!await verifyBuilderUser(client))return json({status:"forbidden"},403);
 if(a.action==="read"){const r=await client.rpc("sitovela_release_admin_read");return r.error?json({status:r.error.code==="42501"?"forbidden":"unavailable"},r.error.code==="42501"?403:503):json({status:"ready",data:r.data})}
 const v=parseReleaseWrite(true,a.operation,a.value);if(!v)return json({status:"invalid"},400);
 const r=await client.rpc("sitovela_release_admin_write",{op:a.operation,v});
 return r.error?json({status:r.error.code==="42501"?"forbidden":r.error.code==="22023"?"invalid":["40001","23505","23514"].includes(r.error.code)?"conflict":"unavailable"},r.error.code==="42501"?403:r.error.code==="22023"?400:["40001","23505","23514"].includes(r.error.code)?409:503):json({status:"saved",id:r.data});
 }catch{return json({status:"unavailable"},503)}
}
