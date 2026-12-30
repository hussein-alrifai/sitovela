import {getAuthSettings} from "@/server/auth-settings";
import {builderOptions} from "@/server/builder-settings";
import {publicSiteClient} from "@/server/builder-clients";
import {uid} from "@/config/site-builder";
import {z} from "zod";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"};
export async function GET(_request:Request,{params}:{params:Promise<{site:string}>}){
 const {site}=await params,auth=getAuthSettings();const missing=()=>new Response("Not found",{status:404,headers});
 if(auth.mode!=="live"||!builderOptions(auth).publish||site.length<3||site.length>48||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(site))return missing();
 try{const r=await publicSiteClient(auth).rpc("sitovela_site_alias_resolve",{a:site});const v=z.object({site:uid,locale:z.enum(["it","en"])}).safeParse(r.data);if(r.error||!v.success)return missing();return new Response(null,{status:307,headers:{...headers,Location:`/s/${v.data.site}/${v.data.locale}/home`}})}catch{return missing()}
}
