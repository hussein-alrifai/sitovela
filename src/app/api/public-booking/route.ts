import {getAuthSettings} from "@/server/auth-settings";
import {operationsEnabled} from "@/server/operations-settings";
import {builderOptions,validStorageKey} from "@/server/builder-settings";
import {boundedBytes,ownOrigin,privateHeaders} from "@/server/builder-intake";
import {storageServiceClient} from "@/server/builder-clients";
import {uid} from "@/config/site-builder";
import {z} from "zod";
export const dynamic="force-dynamic";export const runtime="nodejs";
const schema=z.object({site:uid,slot:uid,request:uid,name:z.string().trim().min(1).max(120),email:z.email().max(254),ack:z.literal(true)}).strict();
const res=(status:string,code=200)=>Response.json({status},{status:code,headers:privateHeaders});
export async function POST(request:Request){
 const auth=getAuthSettings();if(auth.mode!=="live"||!operationsEnabled(auth)||!builderOptions(auth).publish||process.env.PUBLIC_BOOKING_MODE!=="test"||!validStorageKey(process.env.SUPABASE_SERVICE_ROLE_KEY??""))return res("disabled",503);
 if(!ownOrigin(request,auth))return res("forbidden",403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return res("invalid",415);
 try{const p=schema.safeParse(JSON.parse(new TextDecoder().decode(await boundedBytes(request,3000))));if(!p.success)return res("invalid",400);
 const v=p.data,r=await storageServiceClient(auth).rpc("sitovela_public_booking_request",{s:v.site,slot:v.slot,r:v.request,n:v.name,e:v.email});
 return !r.error&&uid.safeParse(r.data).success?res("requested"):res("unavailable",409);
 }catch{return res("unavailable",503)}
}
