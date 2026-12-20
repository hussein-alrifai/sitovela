import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {adminEnabled,adminPorts,handleAdmin} from "@/server/admin-intake";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const settings=getAuthSettings(),store=await cookies();
 return handleAdmin(request,settings,adminEnabled(settings),()=>{
  if(settings.mode!=="live")throw new Error("inactive");
  return adminPorts(browserDataClient(settings,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))}));
 });
}
