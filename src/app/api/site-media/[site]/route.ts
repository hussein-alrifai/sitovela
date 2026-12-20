import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {builderOptions} from "@/server/builder-settings";
import {storageServiceClient} from "@/server/builder-clients";
import {builderJson,ownOrigin} from "@/server/builder-intake";
import {uploadMedia} from "@/server/media-storage";
import {uid} from "@/config/site-builder";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type Props={params:Promise<{site:string}>};
export async function POST(request:Request,{params}:Props){
 const {site}=await params,settings=getAuthSettings();if(settings.mode!=="live"||!builderOptions(settings).media)return builderJson({status:"media_disabled"},503);
 if(!ownOrigin(request,settings)||!uid.safeParse(site).success)return builderJson({status:"forbidden"},403);
 try{const jar=await cookies(),client=browserDataClient(settings,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))});return await uploadMedia(request,client,storageServiceClient(settings),site)}catch{return builderJson({status:"unavailable"},503)}
}
