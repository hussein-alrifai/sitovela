import {randomBytes} from "node:crypto";
import {workspaceRequestSchema,workspaceRowSchema,accessSnapshotSchema,type WorkspaceSnapshot,type WorkspaceRequest,type WorkspaceResult} from "../config/workspaces";
import type {AuthSettings} from "./auth-settings";
import type {SupabaseClient} from "@supabase/supabase-js";
import {verifiedUser} from "./auth-intake";
export const workspaceEnabled=(auth:AuthSettings,env:Record<string,string|undefined>=process.env)=>auth.mode==="live"&&env.WORKSPACE_MODE==="live";
export type WorkspacePorts={verified:()=>Promise<boolean>;snapshot:()=>Promise<{data:unknown;error:unknown}>;create:(input:WorkspaceRequest,token?:string)=>Promise<{data:unknown;error:{code?:string}|null}>};
export function workspacePorts(client:SupabaseClient):WorkspacePorts{return {
 verified:async()=>{const {data,error}=await client.auth.getUser();return !error&&verifiedUser(data.user)},
 snapshot:async()=>client.rpc("sitovela_access_snapshot"),
 create:async(input,token)=>{
  switch(input.operation){
   case "create_workspace":return client.rpc("sitovela_create_workspace",{p_name:input.name});
   case "create_website":return client.rpc("sitovela_create_website",{p_workspace_id:input.workspaceId,p_request_id:input.requestId,p_name:input.name,p_locale:input.defaultLocale});
   case "invite_member":return client.rpc("sitovela_invite_member",{p_workspace_id:input.workspaceId,p_email:input.email,p_role:input.role,p_token:token});
   case "accept_invitation":return client.rpc("sitovela_accept_invitation",{p_token:input.code});
   case "manage_member":return client.rpc("sitovela_manage_member",{p_workspace_id:input.workspaceId,p_user_id:input.userId,p_role:input.role});
   case "revoke_invitation":return client.rpc("sitovela_revoke_invitation",{p_workspace_id:input.workspaceId,p_invitation_id:input.invitationId});
  }
 }
}}
export async function readWorkspaceSnapshot(ports:WorkspacePorts):Promise<WorkspaceSnapshot>{
 try{if(!await ports.verified())return {kind:"unavailable"};const result=await ports.snapshot();if(result.error)return {kind:"unavailable"};const parsed=accessSnapshotSchema.safeParse(result.data);return parsed.success?{kind:"ready",...parsed.data}:{kind:"unavailable"};}catch{return {kind:"unavailable"}}
}
const json=(status:WorkspaceResult,http=200,extra:Record<string,unknown>={})=>Response.json({status,...extra},{status:http,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
export async function readBoundedJson(request:Request):Promise<unknown>{
 const limit=3000;if(Number(request.headers.get("content-length"))>limit||!request.body)throw new Error("size");
 const reader=request.body.getReader(),decoder=new TextDecoder("utf8",{fatal:true});let size=0,text="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error("size")}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}finally{reader.releaseLock()}
}
const success:Record<WorkspaceRequest["operation"],WorkspaceResult>={create_workspace:"workspace_created",create_website:"website_created",invite_member:"invitation_created",accept_invitation:"invitation_accepted",manage_member:"member_updated",revoke_invitation:"invitation_revoked"};
export async function handleWorkspace(request:Request,auth:AuthSettings,enabled:boolean,ports:()=>WorkspacePorts){
 if(auth.mode!=="live"||!enabled)return json("disabled",503);
 if(request.headers.get("origin")!==auth.origin||request.headers.get("sec-fetch-site")==="cross-site")return json("forbidden",403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json("invalid",415);
 let body:unknown;try{body=await readBoundedJson(request)}catch{return json("invalid",400)}
 const input=workspaceRequestSchema.safeParse(body);if(!input.success)return json("invalid",400);
 try{
  const adapter=ports();if(!await adapter.verified())return json("not_authenticated",401);
  const token=input.data.operation==="invite_member"?randomBytes(32).toString("hex"):undefined;
  const result=await adapter.create(input.data,token);if(result.error){
   if(result.error.code==="42501")return json("forbidden",403);
   if(result.error.code==="23514")return json("limit",409);
   if(result.error.code==="22023"||result.error.code==="23505")return json("invalid",400);
   return json("unavailable",503);
  }
  if(!workspaceRowSchema.shape.id.safeParse(result.data).success)return json("unavailable",503);
  return json(success[input.data.operation],200,token?{code:token}:{});
 }catch{return json("unavailable",503)}
}
