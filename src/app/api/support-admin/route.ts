import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {adminEnabled} from "@/server/admin-intake";
import {growthEnabled} from "@/server/growth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {boundedBytes,ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {supportAdminRequest} from "@/config/growth";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!adminEnabled(auth)||!growthEnabled(auth))return json({status:"disabled"},503);
 if(!ownOrigin(request,auth))return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 try{const p=supportAdminRequest.safeParse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBytes(request,10000))));if(!p.success)return json({status:"invalid"},400);
 const jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
 if(!await verifyBuilderUser(client))return json({status:"forbidden"},403);
 const a=p.data,r=a.action==="read"?await client.rpc("sitovela_support_admin_read"):await client.rpc("sitovela_support_admin_change",{t:a.id,expected:a.expected,next_state:a.next,body:a.body});
 return r.error?json({status:r.error.code==="42501"?"forbidden":"conflict"},r.error.code==="42501"?403:409):json({status:a.action==="read"?"ready":"saved",data:r.data});
 }catch{return json({status:"unavailable"},503)}
}
