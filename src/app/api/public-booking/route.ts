import {publicTestActionsOpen} from "@/server/preview-controls";
import {readStrictJson} from "@/server/strict-json";
import {getAuthSettings} from "@/server/auth-settings";
import {operationsEnabled} from "@/server/operations-settings";
import {builderOptions,validStorageKey} from "@/server/builder-settings";
import {ownOrigin,privateHeaders} from "@/server/builder-intake";
import {storageServiceClient} from "@/server/builder-clients";
import {uid} from "@/config/site-builder";
import {z} from "zod";
export const dynamic="force-dynamic";export const runtime="nodejs";
const schema=z.object({site:uid,slot:uid,request:uid,name:z.string().trim().min(1).max(120),email:z.email().max(254),ack:z.literal(true)}).strict();
const res=(status:string,code=200)=>Response.json({status},{status:code,headers:privateHeaders});
export async function POST(request:Request){
 const auth=getAuthSettings();if(!publicTestActionsOpen()||auth.mode!=="live"||!operationsEnabled(auth)||!builderOptions(auth).publish||process.env.PUBLIC_BOOKING_MODE!=="test"||!validStorageKey(process.env.SUPABASE_SERVICE_ROLE_KEY??""))return res("disabled",503);
 if(!ownOrigin(request,auth))return res("forbidden",403);
 const body=await readStrictJson(request,3000);if(!body.ok)return res("invalid",body.status);
 try{const p=schema.safeParse(body.data);if(!p.success)return res("invalid",400);
 const v=p.data,r=await storageServiceClient(auth).rpc("sitovela_public_booking_request",{s:v.site,slot:v.slot,r:v.request,n:v.name,e:v.email});
 if(r.error)return res(r.error.code==="42501"?"disabled":r.error.code==="22023"?"invalid":"unavailable",r.error.code==="42501"?403:r.error.code==="22023"?400:["40001","23505","23514"].includes(r.error.code)?409:503);
 return uid.safeParse(r.data).success?res("requested"):res("unavailable",503);
 }catch{return res("unavailable",503)}
}
