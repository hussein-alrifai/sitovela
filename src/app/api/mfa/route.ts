import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {workspaceEnabled} from "@/server/workspace-intake";
import {handleMfa} from "@/server/mfa-intake";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const settings=getAuthSettings(),store=await cookies();
 return handleMfa(request,settings,workspaceEnabled(settings),()=>{
  if(settings.mode!=="live")throw new Error("inactive");
  return browserDataClient(settings,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))});
 });
}
