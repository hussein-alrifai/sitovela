import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {adminEnabled} from "@/server/admin-intake";
import {operationsEnabled} from "@/server/operations-settings";
import {browserDataClient} from "@/server/auth-clients";
import {boundedBytes,ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {uid} from "@/config/site-builder";
import {z} from "zod";
export const dynamic="force-dynamic";
const data=(v:unknown,status=200)=>Response.json(v,{status,headers:privateHeaders});
const schema=z.discriminatedUnion("action",[z.object({action:z.literal("read")}).strict(),z.object({action:z.literal("change"),module:z.enum(["managed","domains"]),id:uid,expected:z.string().max(20),next:z.string().max(20),reason:z.string().trim().min(5).max(160)}).strict()]);
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!adminEnabled(auth)||!operationsEnabled(auth))return data({status:"disabled"},503);
 if(!ownOrigin(request,auth))return data({status:"forbidden"},403);
 try{const p=schema.safeParse(JSON.parse(new TextDecoder().decode(await boundedBytes(request,4000))));if(!p.success)return data({status:"invalid"},400);
 const jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
 if(!await verifyBuilderUser(client))return data({status:"forbidden"},403);
 const a=p.data,r=a.action==="read"?await client.rpc("sitovela_ops_admin_read"):await client.rpc("sitovela_ops_admin_change",{m:a.module,target:a.id,expected:a.expected,next_state:a.next,why:a.reason});
 return r.error?data({status:r.error.code==="42501"?"forbidden":"conflict"},r.error.code==="42501"?403:409):data({status:a.action==="read"?"ready":"saved",data:r.data});
 }catch{return data({status:"unavailable"},503)}
}
