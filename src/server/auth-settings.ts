import {parseSiteOrigin} from "../i18n/site-origin";
type Demo={mode:"demo"};
type Disabled={mode:"disabled"};
export type LiveAuth={mode:"live";origin:string;url:string;key:string;privacyUrl:string;secure:boolean};
export type AuthSettings=Demo|Disabled|LiveAuth;
function loopback(origin:string){const url=new URL(origin);return url.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(url.hostname)}
export function isPublicAuthKey(key:string){
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
 try{
  const parts=key.split(".");
  if(parts.length!==3||!parts[2])return false;
  const payload=JSON.parse(Buffer.from(parts[1],"base64url").toString("utf8"));
  return payload.role==="anon";
 }catch{return false}
}
export function getAuthSettings(env:Record<string,string|undefined>=process.env):AuthSettings{
 if(!env.AUTH_MODE||env.AUTH_MODE==="demo")return {mode:"demo"};
 if(env.AUTH_MODE!=="live")return {mode:"disabled"};
 try{
  const origin=parseSiteOrigin(env.AUTH_ALLOWED_ORIGIN),url=parseSiteOrigin(env.SUPABASE_URL);
  const key=env.SUPABASE_PUBLISHABLE_KEY??"",privacy=new URL(env.AUTH_PRIVACY_URL??"");
  if(!origin||!url||!isPublicAuthKey(key)||env.AUTH_EMAIL_CONFIRMATION_READY!=="true")return {mode:"disabled"};
  const local=loopback(origin)&&env.VERCEL!=="1";
  if(!(origin.startsWith("https://")||local)||!(url.startsWith("https://")||(local&&loopback(url))))return {mode:"disabled"};
  if(privacy.username||privacy.password||!(privacy.protocol==="https:"||(local&&privacy.origin===origin)))return {mode:"disabled"};
  // No service role key or secrets are ever used by Auth.
  return {mode:"live",origin,url,key,privacyUrl:privacy.href,secure:!local};
 }catch{return {mode:"disabled"}}
}
