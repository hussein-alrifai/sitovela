import {cookies} from "next/headers";
import {authCookiePrefix,profileDisplay} from "@/config/auth";
import {getAuthSettings} from "./auth-settings";
import {browserSessionClient} from "./auth-clients";
import {verifiedUser} from "./auth-intake";
export type AccountProfile={email:string;name:string;business:string};
export async function getAccountProfile():Promise<AccountProfile|null>{
 const settings=getAuthSettings();if(settings.mode!=="live")return null;
 const store=await cookies();
 if(!store.getAll().some(c=>authCookiePrefix(c.name)))return null;
 try{
  // Account-only proxy refreshes and forwards changed cookies before this read.
  const auth=browserSessionClient(settings,{getAll:()=>store.getAll(),setAll:()=>{}});
  const result=await auth.getUser(),user=result.data.user;
  if(result.error||!verifiedUser(user))return null;
  return {email:user.email!,name:profileDisplay(user.user_metadata?.full_name,100),business:profileDisplay(user.user_metadata?.business_name,120)};
 }catch{return null}
}
