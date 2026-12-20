import {cookies} from "next/headers";
import {authCookiePrefix} from "@/config/auth";
import {getAuthSettings} from "@/server/auth-settings";
import {browserSessionClient,temporaryAuthClient} from "@/server/auth-clients";
import {handleAuth} from "@/server/auth-intake";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const settings=getAuthSettings(),store=await cookies();
 return handleAuth(request,settings,()=>{
  if(settings.mode!=="live")throw new Error("inactive");
  return {
   session:browserSessionClient(settings,{getAll:()=>store.getAll(),setAll:values=>values.forEach(({name,value,options})=>store.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"}))}),
   temporary:temporaryAuthClient(settings),
   clear:()=>store.getAll().filter(c=>authCookiePrefix(c.name)).forEach(c=>store.set(c.name,"",{path:"/",maxAge:0,httpOnly:true,sameSite:"lax",secure:settings.secure}))
  };
 });
}
