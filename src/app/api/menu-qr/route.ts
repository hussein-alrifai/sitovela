import {getAuthSettings} from "@/server/auth-settings";
import {readPublishedSite} from "@/server/site-public";
import {publicGrowthFlags} from "@/server/growth-public";
import {uid} from "@/config/site-builder";
import QRCode from "qrcode";
export const dynamic="force-dynamic";export const runtime="nodejs";
export async function GET(request:Request){
 const auth=getAuthSettings(),url=new URL(request.url),site=url.searchParams.get("site"),lang=url.searchParams.get("lang");
 if(auth.mode!=="live"||!uid.safeParse(site).success||!(lang==="it"||lang==="en"))return new Response(null,{status:404});
 const doc=await readPublishedSite(site!),flags=await publicGrowthFlags(site!);
 if(!doc||!doc.pages.some(p=>p.locale===lang)||!flags?.menu)return new Response(null,{status:404});
 const png=await QRCode.toBuffer(auth.origin+"/s/"+site+"/"+lang+"/tools/menu",{type:"png",width:512,margin:4,errorCorrectionLevel:"M"});
 return new Response(new Uint8Array(png),{headers:{"Content-Type":"image/png","Content-Disposition":"attachment; filename=sitovela-menu-qr.png","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
