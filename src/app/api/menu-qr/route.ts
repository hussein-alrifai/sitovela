import {getAuthSettings} from "@/server/auth-settings";
import {readPublishedAddress} from "@/server/site-public";
import {publicGrowthFlags} from "@/server/growth-public";
import {resolvePublishedAddress} from "@/server/site-alias";
import QRCode from "qrcode";
export const dynamic="force-dynamic";export const runtime="nodejs";
export async function GET(request:Request){
 const auth=getAuthSettings(),url=new URL(request.url),site=url.searchParams.get("site"),lang=url.searchParams.get("lang");
 if(auth.mode!=="live"||!site||!(lang==="it"||lang==="en"))return new Response(null,{status:404});
 const r=await readPublishedAddress(site);if(!r)return new Response(null,{status:404});
 const {doc}=r,flags=await publicGrowthFlags(r.site);
 if(!doc||!doc.pages.some(p=>p.locale===lang)||!flags?.menu)return new Response(null,{status:404});
 const publicAddress=await resolvePublishedAddress(site);
 const png=await QRCode.toBuffer(auth.origin+"/s/"+(publicAddress?.alias??site)+"/"+lang+"/tools/menu",{type:"png",width:512,margin:4,errorCorrectionLevel:"M"});
 return new Response(new Uint8Array(png),{headers:{"Content-Type":"image/png","Content-Disposition":"attachment; filename=sitoconte-menu-qr.png","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
