import type {SupabaseClient} from "@supabase/supabase-js";
import {builderRequestSchema,builderSnapshotSchema,siteDocumentSchema,validActionLinks,maxDocumentBytes,type BuilderResult,type BuilderSnapshot,type BuilderRequest} from "../config/site-builder";
import {z} from "zod";
import type {AuthSettings} from "./auth-settings";
import {verifiedUser} from "./auth-intake";
import {builderOptions} from "./builder-settings";
export const privateHeaders={"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
export const builderJson=(data:BuilderResult,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function boundedBytes(request:Request,limit:number):Promise<Uint8Array>{
 if(Number(request.headers.get("content-length"))>limit||!request.body)throw new Error("size");
 const reader=request.body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new Error("size")}chunks.push(value)}const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength}return bytes}finally{reader.releaseLock()}
}
export const ownOrigin=(r:Request,s:AuthSettings)=>s.mode==="live"&&r.headers.get("origin")===s.origin&&r.headers.get("sec-fetch-site")!=="cross-site";
export async function verifyBuilderUser(client:SupabaseClient){const {data,error}=await client.auth.getUser();return !error&&verifiedUser(data.user)}
export async function readBuilderSnapshot(client:SupabaseClient,site:string):Promise<BuilderSnapshot|null>{
 try{if(!await verifyBuilderUser(client))return null;const r=await client.rpc("sitovela_builder_read",{p_site:site});if(r.error)return null;const p=builderSnapshotSchema.safeParse(r.data);return p.success&&p.data.site_id===site?p.data:null}catch{return null}
}
export const builderDbError=(code?:string)=>code==="42501"?builderJson({status:"forbidden"},403):code==="40001"?builderJson({status:"conflict"},409):code==="23514"||code==="23505"?builderJson({status:"limit"},409):code==="22023"?builderJson({status:"invalid"},400):builderJson({status:"unavailable"},503);
const publishResponse=z.object({version:z.string().uuid().nullable(),action:z.enum(["publish","rollback","unpublish"])}).strict();
type Ports={verified:()=>Promise<boolean>;read:(site:string)=>Promise<{data:unknown;error:{code?:string}|null}>;save:(r:Extract<BuilderRequest,{operation:"save"}>)=>Promise<{data:unknown;error:{code?:string}|null}>;publication:(r:Extract<BuilderRequest,{operation:"publication"}>)=>Promise<{data:unknown;error:{code?:string}|null}>};
export function builderPorts(client:SupabaseClient):Ports{return {
 verified:()=>verifyBuilderUser(client),
 read:async(site)=>client.rpc("sitovela_builder_read",{p_site:site}),
 save:async(r)=>client.rpc("sitovela_builder_save",{p_site:r.site,p_expected:r.expected,p_document:r.document}),
 publication:async(r)=>client.rpc("sitovela_builder_publish",{p_site:r.site,p_action:r.action,p_expected_revision:r.expectedRevision,p_expected_version:r.expectedVersion,p_source_version:r.sourceVersion,p_request:r.requestId})
}}
export async function handleBuilder(request:Request,auth:AuthSettings,options:ReturnType<typeof builderOptions>,getPorts:()=>Ports){
 if(auth.mode!=="live"||!options.enabled)return builderJson({status:"disabled"},503);
 if(!ownOrigin(request,auth))return builderJson({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return builderJson({status:"invalid"},415);
 let body:unknown;
 try{body=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBytes(request,maxDocumentBytes)))}catch{return builderJson({status:"invalid"},400)}
 const r=builderRequestSchema.safeParse(body);if(!r.success||r.data.operation==="remove_media")return builderJson({status:"invalid"},400);
 const v=r.data;if(v.operation==="publication"&&!options.publish)return builderJson({status:"disabled"},503);
 try{const p=getPorts();if(!await p.verified())return builderJson({status:"not_authenticated"},401);
  if(v.operation==="read"){const s=await p.read(v.site);if(s.error)return builderDbError(s.error.code);const parsed=builderSnapshotSchema.safeParse(s.data);return parsed.success&&parsed.data.site_id===v.site?builderJson({status:"ready",snapshot:parsed.data}):builderJson({status:"unavailable"},503)}
  if(v.operation==="save"){const result=await p.save(v);if(result.error)return builderDbError(result.error.code);return result.data===v.expected+1?builderJson({status:"saved",revision:result.data as number}):builderJson({status:"unavailable"},503)}
  if((v.action==="rollback")!==Boolean(v.sourceVersion))return builderJson({status:"invalid"},400);
  const result=await p.publication(v);if(result.error)return builderDbError(result.error.code);const parsed=publishResponse.safeParse(result.data);return parsed.success&&parsed.data.action===v.action?builderJson({status:"publication_saved",...parsed.data}):builderJson({status:"unavailable"},503);
 }catch{return builderJson({status:"unavailable"},503)}
}
export function validPublishedDocument(data:unknown){const doc=siteDocumentSchema.safeParse(data);return doc.success&&validActionLinks(doc.data)?doc.data:null}
