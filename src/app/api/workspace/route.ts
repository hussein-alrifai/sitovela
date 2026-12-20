import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {handleWorkspace,workspaceEnabled,workspacePorts} from "@/server/workspace-intake";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const settings=getAuthSettings(),store=await cookies();
 return handleWorkspace(request,settings,workspaceEnabled(settings),()=>{
  if(settings.mode!=="live")throw new Error("inactive");
  return workspacePorts(browserDataClient(settings,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))}));
 });
}
