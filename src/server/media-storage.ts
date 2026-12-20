import "server-only";
import {z} from "zod";
import {createHash} from "node:crypto";
import type {SupabaseClient} from "@supabase/supabase-js";
import {uid,maxUploadBytes,maxMediaBytes} from "../config/site-builder";
import {boundedBytes,builderDbError,builderJson,privateHeaders,verifyBuilderUser} from "./builder-intake";
import {normalizeMediaImage} from "./media-image";
const bucket="sitovela-site-media";
const pathPattern=/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/;
const digest=z.string().regex(/^[0-9a-f]{64}$/);
const path=z.string().regex(pathPattern);
const reserved=z.object({id:uid,path}).strict();
const removal=z.object({id:uid,path,sha256:digest}).strict();
const resolved=z.object({path,sha256:digest,bytes:z.number().int().positive().max(maxMediaBytes)}).strict();
const matches=(p:string,site:string,id:string)=>p.endsWith("/"+site+"/"+id+".webp")&&pathPattern.test(p);
async function finalize(service:SupabaseClient,id:string,sha:string,action:"ready"|"removed"){const r=await service.rpc("sitovela_media_finalize",{p_id:id,p_sha:sha,p_action:action});return !r.error&&r.data===id}
export async function uploadMedia(request:Request,client:SupabaseClient,service:SupabaseClient,site:string){
 if(!await verifyBuilderUser(client))return builderJson({status:"not_authenticated"},401);
 // Gate before CPU-bound processing; database reservation repeats write permission and quota under lock.
 const gate=await client.rpc("sitovela_builder_read",{p_site:site});if(gate.error)return builderDbError(gate.error.code);
 if(gate.data?.site_id!==site||gate.data?.can_edit!==true)return builderJson({status:"forbidden"},403);
 let sanitized:Awaited<ReturnType<typeof normalizeMediaImage>>,name:string;
 try{name=decodeURIComponent(request.headers.get("x-media-name")??"").trim();if(name.length<1||name.length>100||/[\x00-\x1f\x7f]/.test(name))throw new Error("name");sanitized=await normalizeMediaImage(await boundedBytes(request,maxUploadBytes),request.headers.get("content-type")??"")}catch{return builderJson({status:"invalid"},400)}
 const r=await client.rpc("sitovela_media_reserve",{p_site:site,p_name:name,p_bytes:sanitized.bytes.byteLength,p_width:sanitized.width,p_height:sanitized.height,p_sha:sanitized.sha256});
 if(r.error)return builderDbError(r.error.code);
 const p=reserved.safeParse(r.data);if(!p.success||!matches(p.data.path,site,p.data.id))return builderJson({status:"unavailable"},503);
 const uploaded=await service.storage.from(bucket).upload(p.data.path,sanitized.bytes,{contentType:"image/webp",upsert:false,cacheControl:"0"});
 if(uploaded.error){
  // If upload outcome is uncertain, remove exact reserved object; only free reservation when removal succeeds.
  const removed=await service.storage.from(bucket).remove([p.data.path]);if(!removed.error)await finalize(service,p.data.id,sanitized.sha256,"removed");
  return builderJson({status:"unavailable"},503);
 }
 if(!await finalize(service,p.data.id,sanitized.sha256,"ready"))return builderJson({status:"unavailable"},503);
 return builderJson({status:"media_uploaded",id:p.data.id});
}
export async function removeMedia(client:SupabaseClient,service:SupabaseClient,site:string,media:string){
 if(!await verifyBuilderUser(client))return builderJson({status:"not_authenticated"},401);
 const r=await client.rpc("sitovela_media_remove",{p_site:site,p_media:media});if(r.error)return builderDbError(r.error.code);
 const p=removal.safeParse(r.data);if(!p.success||p.data.id!==media||!matches(p.data.path,site,media))return builderJson({status:"unavailable"},503);
 const removed=await service.storage.from(bucket).remove([p.data.path]);if(removed.error||!await finalize(service,media,p.data.sha256,"removed"))return builderJson({status:"unavailable"},503);
 return builderJson({status:"media_removed"});
}
export async function downloadMedia(client:SupabaseClient,service:SupabaseClient,site:string,media:string,pub:boolean){
 if(!pub&&!await verifyBuilderUser(client))return new Response(null,{status:404,headers:privateHeaders});
 const r=await client.rpc("sitovela_media_resolve",{p_site:site,p_media:media,p_public:pub});
 const p=resolved.safeParse(r.data);if(r.error||!p.success||!matches(p.data.path,site,media))return new Response(null,{status:404,headers:privateHeaders});
 const file=await service.storage.from(bucket).download(p.data.path);if(file.error||!file.data||file.data.size!==p.data.bytes||file.data.size>maxMediaBytes)return new Response(null,{status:404,headers:privateHeaders});
 const bytes=await file.data.arrayBuffer();if(createHash("sha256").update(new Uint8Array(bytes)).digest("hex")!==p.data.sha256)return new Response(null,{status:404,headers:privateHeaders});
 return new Response(bytes,{headers:{...privateHeaders,"Content-Type":"image/webp","Content-Length":String(bytes.byteLength),"Content-Security-Policy":"default-src 'none'; sandbox","Content-Disposition":"inline"}});
}
