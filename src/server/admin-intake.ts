import type {SupabaseClient} from "@supabase/supabase-js";
import {adminGateSchema,adminReadSchema,adminRequestSchema,type AdminRequest,type AdminResult,type AdminRead} from "../config/admin";
import {verifiedUser} from "./auth-intake";
import {readBoundedJson,workspaceEnabled} from "./workspace-intake";
import type {AuthSettings} from "./auth-settings";
export const adminEnabled=(settings:AuthSettings,env:Record<string,string|undefined>=process.env)=>workspaceEnabled(settings,env)&&env.ADMIN_MODE==="live";
export type AdminPorts={verified:()=>Promise<boolean>;gate:()=>Promise<{data:unknown;error:unknown}>;execute:(request:AdminRequest)=>Promise<{data:unknown;error:{code?:string}|null}>};
export function adminPorts(client:SupabaseClient):AdminPorts{return {
 verified:async()=>{const {data,error}=await client.auth.getUser();return !error&&verifiedUser(data.user)},
 gate:async()=>client.rpc("sitovela_admin_gate"),
 execute:async(r)=>r.operation==="read"?client.rpc("sitovela_admin_read",{p_section:r.section,p_query:r.query,p_page:r.page,p_anchor:r.anchor}):r.operation==="change_plan"?client.rpc("sitovela_admin_change_plan",{p_workspace_id:r.id,p_expected:r.expected,p_plan:r.plan,p_reason:r.reason}):client.rpc("sitovela_admin_change_lead",{p_reference:r.id,p_expected:r.expected,p_status:r.status,p_reason:r.reason})
}}
export async function adminGate(ports:AdminPorts):Promise<"allowed"|"step_up"|"denied"|"not_authenticated"|"unavailable">{
 try{if(!await ports.verified())return "not_authenticated";const r=await ports.gate();if(r.error)return "unavailable";const p=adminGateSchema.safeParse(r.data);return p.success?p.data:"unavailable"}catch{return "unavailable"}
}
export async function readAdminOverview(ports:AdminPorts):Promise<AdminRead|null>{
 try{const r=await ports.execute({operation:"read",section:"overview",query:"",page:0,anchor:null});if(r.error)return null;const p=adminReadSchema.safeParse(r.data);return p.success&&p.data.section==="overview"?p.data:null}catch{return null}
}
const json=(data:AdminResult,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer"}});
export async function handleAdmin(request:Request,settings:AuthSettings,enabled:boolean,getPorts:()=>AdminPorts){
 if(settings.mode!=="live"||!enabled)return json({status:"disabled"},503);
 if(request.headers.get("origin")!==settings.origin||request.headers.get("sec-fetch-site")==="cross-site")return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 let body:unknown;try{body=await readBoundedJson(request)}catch{return json({status:"invalid"},400)}
 const input=adminRequestSchema.safeParse(body);if(!input.success)return json({status:"invalid"},400);
 try{
  const ports=getPorts(),gate=await adminGate(ports);
  if(gate==="not_authenticated")return json({status:"not_authenticated"},401);
  if(gate==="unavailable")return json({status:"unavailable"},503);
  if(gate!=="allowed")return json({status:"forbidden"},403);
  const r=await ports.execute(input.data);
  if(r.error){switch(r.error.code){case "42501":return json({status:"forbidden"},403);case "40001":return json({status:"conflict"},409);case "23514":return json({status:"limit"},409);case "22023":return json({status:"invalid"},400);default:return json({status:"unavailable"},503)}}
  if(input.data.operation==="read"){const p=adminReadSchema.safeParse(r.data);return p.success&&p.data.section===input.data.section&&p.data.page===input.data.page?json({status:"ok",data:p.data}):json({status:"unavailable"},503)}
  return r.data===input.data.id?json({status:"saved"}):json({status:"unavailable"},503);
 }catch{return json({status:"unavailable"},503)}
}
