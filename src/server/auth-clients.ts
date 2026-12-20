import {createServerClient,type CookieOptions} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {authCookieName} from "../config/auth";
import type {LiveAuth} from "./auth-settings";
export type AuthCookie={name:string;value:string;options?:CookieOptions};
export type CookieAdapter={getAll:()=>{name:string;value:string}[];setAll:(cookies:AuthCookie[])=>void};
const uncachedFetch:typeof fetch=(input,init)=>fetch(input,{...init,cache:"no-store",signal:init?.signal??AbortSignal.timeout(8000)});
export function browserDataClient(settings:LiveAuth,adapter:CookieAdapter){
 return createServerClient(settings.url,settings.key,{
  cookieOptions:{name:authCookieName,path:"/",httpOnly:true,secure:settings.secure,sameSite:"lax"},
  cookies:{getAll:adapter.getAll,setAll:adapter.setAll},
  global:{fetch:uncachedFetch}
 });
}
export function browserSessionClient(settings:LiveAuth,adapter:CookieAdapter){return browserDataClient(settings,adapter).auth}
// Request-only flows never write a browser session, including password recovery.
export function temporaryAuthClient(settings:LiveAuth){
 return createClient(settings.url,settings.key,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:"pkce"},
  global:{fetch:uncachedFetch}
 }).auth;
}
