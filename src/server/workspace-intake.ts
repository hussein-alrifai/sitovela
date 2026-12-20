import {workspaceRequestSchema,workspaceRowSchema,websiteRowSchema,previewDraftLimit,type WorkspaceSnapshot,type WorkspaceRequest,type WorkspaceResult} from "../config/workspaces";
import type {AuthSettings} from "./auth-settings";
import type {SupabaseClient} from "@supabase/supabase-js";
import {verifiedUser} from "./auth-intake";
export const workspaceEnabled=(auth:AuthSettings,env:Record<string,string|undefined>=process.env)=>auth.mode==="live"&&env.WORKSPACE_MODE==="live";
export type WorkspacePorts={verified:()=>Promise<boolean>;listWorkspaces:()=>Promise<{data:unknown;error:unknown}>;listWebsites:(workspaceId:string)=>Promise<{data:unknown;error:unknown}>;create:(input:WorkspaceRequest)=>Promise<{data:unknown;error:{code?:string}|null}>};
export function workspacePorts(client:SupabaseClient):WorkspacePorts{return {
 verified:async()=>{const {data,error}=await client.auth.getUser();return !error&&verifiedUser(data.user)},
 listWorkspaces:async()=>client.from("sitovela_workspaces").select("id,name,created_at").limit(2),
 listWebsites:async(id)=>client.from("sitovela_websites").select("id,workspace_id,name,default_locale,state,created_at").eq("workspace_id",id).order("created_at",{ascending:true}).order("id",{ascending:true}).limit(previewDraftLimit+1),
 create:async(input)=>input.operation==="create_workspace"?client.rpc("sitovela_create_workspace",{p_name:input.name}):client.rpc("sitovela_create_website",{p_workspace_id:input.workspaceId,p_request_id:input.requestId,p_name:input.name,p_locale:input.defaultLocale})
}}
export async function readWorkspaceSnapshot(ports:WorkspacePorts):Promise<WorkspaceSnapshot>{
 try{
  if(!await ports.verified())return {kind:"unavailable"};
  const result=await ports.listWorkspaces();if(result.error)return {kind:"unavailable"};
  const parsed=workspaceRowSchema.array().max(1).safeParse(result.data);if(!parsed.success)return {kind:"unavailable"};
  const workspace=parsed.data[0]??null;if(!workspace)return {kind:"ready",workspace:null,websites:[]};
  const sites=await ports.listWebsites(workspace.id);if(sites.error)return {kind:"unavailable"};
  const rows=websiteRowSchema.array().max(previewDraftLimit).safeParse(sites.data);
  if(!rows.success||rows.data.some(site=>site.workspace_id!==workspace.id))return {kind:"unavailable"};
  return {kind:"ready",workspace,websites:rows.data};
 }catch{return {kind:"unavailable"}}
}
const json=(status:WorkspaceResult,http=200)=>Response.json({status},{status:http,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
async function readJson(request:Request):Promise<unknown>{
 const limit=3000;if(Number(request.headers.get("content-length"))>limit||!request.body)throw new Error("size");
 const reader=request.body.getReader(),decoder=new TextDecoder("utf8",{fatal:true});let size=0,text="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error("size")}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}finally{reader.releaseLock()}
}
export async function handleWorkspace(request:Request,auth:AuthSettings,enabled:boolean,ports:()=>WorkspacePorts){
 if(auth.mode!=="live"||!enabled)return json("disabled",503);
 if(request.headers.get("origin")!==auth.origin||request.headers.get("sec-fetch-site")==="cross-site")return json("forbidden",403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json("invalid",415);
 let body:unknown;try{body=await readJson(request)}catch{return json("invalid",400)}
 const input=workspaceRequestSchema.safeParse(body);if(!input.success)return json("invalid",400);
 try{
  const adapter=ports();if(!await adapter.verified())return json("not_authenticated",401);
  const result=await adapter.create(input.data);if(result.error){
   if(result.error.code==="42501")return json("forbidden",403);
   if(result.error.code==="23514")return json("limit",409);
   if(result.error.code==="22023")return json("invalid",400);
   return json("unavailable",503);
  }
  if(!workspaceRowSchema.shape.id.safeParse(result.data).success)return json("unavailable",503);
  return json(input.data.operation==="create_workspace"?"workspace_created":"website_created");
 }catch{return json("unavailable",503)}
}
