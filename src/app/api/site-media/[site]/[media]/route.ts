import {cookies} from "next/headers";
import {getAuthSettings,type LiveAuth} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {builderOptions} from "@/server/builder-settings";
import {publicSiteClient,storageServiceClient} from "@/server/builder-clients";
import {builderJson,ownOrigin,privateHeaders} from "@/server/builder-intake";
import {downloadMedia,removeMedia} from "@/server/media-storage";
import {uid} from "@/config/site-builder";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type Props={params:Promise<{site:string;media:string}>};
const missing=()=>new Response(null,{status:404,headers:privateHeaders});
async function userClient(settings:LiveAuth,write:boolean){const jar=await cookies();return browserDataClient(settings,{getAll:()=>jar.getAll(),setAll:values=>{if(write)values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))}})}
export async function GET(request:Request,{params}:Props){
 const {site,media}=await params,settings=getAuthSettings(),opts=builderOptions(settings),scope=new URL(request.url).searchParams.get("scope");
 if(settings.mode!=="live"||!opts.media||!uid.safeParse(site).success||!uid.safeParse(media).success||!["draft","public"].includes(scope??"")||(scope==="public"&&!opts.publish))return missing();
 try{return await downloadMedia(scope==="public"?publicSiteClient(settings):await userClient(settings,false),storageServiceClient(settings),site,media,scope==="public")}catch{return missing()}
}
export async function DELETE(request:Request,{params}:Props){
 const {site,media}=await params,settings=getAuthSettings();if(settings.mode!=="live"||!builderOptions(settings).media)return builderJson({status:"media_disabled"},503);
 if(!ownOrigin(request,settings)||!uid.safeParse(site).success||!uid.safeParse(media).success)return builderJson({status:"forbidden"},403);
 try{return await removeMedia(await userClient(settings,true),storageServiceClient(settings),site,media)}catch{return builderJson({status:"unavailable"},503)}
}
