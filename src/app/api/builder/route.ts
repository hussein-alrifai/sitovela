import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {builderOptions} from "@/server/builder-settings";
import {builderPorts,handleBuilder} from "@/server/builder-intake";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function POST(request:Request){
 const settings=getAuthSettings(),store=await cookies();
 return handleBuilder(request,settings,builderOptions(settings),()=>{
  if(settings.mode!=="live")throw new Error("inactive");
  return builderPorts(browserDataClient(settings,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))}));
 });
}
