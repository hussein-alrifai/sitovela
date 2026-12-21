import "server-only";
import {z} from "zod";
import {parseSiteOrigin} from "@/i18n/site-origin";
type Demo={mode:"demo"};
type Disabled={mode:"disabled"};
type Live={mode:"live";origin:string;privacyUrl:string;dbUrl:string;dbKey:string;hashKey:string;notify?:{apiKey:string;from:string;to:string}};
export type IntakeSettings=Demo|Disabled|Live;
export function getIntakeSettings(env:Record<string,string|undefined>=process.env):IntakeSettings{
 if(!env.LEAD_INTAKE_MODE||env.LEAD_INTAKE_MODE==="demo")return {mode:"demo"};
 if(env.LEAD_INTAKE_MODE!=="live")return {mode:"disabled"};
 try{
  const origin=parseSiteOrigin(env.LEAD_ALLOWED_ORIGIN);
  const dbUrl=parseSiteOrigin(env.SUPABASE_URL);
  const privacy=new URL(env.LEAD_PRIVACY_URL??"");
  if(!origin?.startsWith("https://")||!dbUrl?.startsWith("https://")||privacy.protocol!=="https:"||privacy.username||privacy.password||!env.SUPABASE_SERVICE_ROLE_KEY||!(env.LEAD_HASH_SECRET&&env.LEAD_HASH_SECRET.length>=32))return {mode:"disabled"};
  const notifyValues=[env.RESEND_API_KEY,env.LEAD_NOTIFY_FROM,env.LEAD_NOTIFY_TO];
  let notify:Live["notify"];
  if(notifyValues.some(Boolean)){
   if(!notifyValues.every(Boolean)||!z.email().safeParse(env.LEAD_NOTIFY_FROM).success||!z.email().safeParse(env.LEAD_NOTIFY_TO).success)return {mode:"disabled"};
   notify={apiKey:env.RESEND_API_KEY!,from:env.LEAD_NOTIFY_FROM!,to:env.LEAD_NOTIFY_TO!};
  }
  return {mode:"live",origin,privacyUrl:privacy.href,dbUrl,dbKey:env.SUPABASE_SERVICE_ROLE_KEY,hashKey:env.LEAD_HASH_SECRET,notify};
 }catch{return {mode:"disabled"}}
}
