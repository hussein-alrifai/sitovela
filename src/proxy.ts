import { NextResponse, type NextRequest } from "next/server";
import { languageCookie,preferredLocale } from "./i18n/preference";
import { isPublicPath,localizedPath,localeFromPath,stripLocale } from "./i18n/paths";
import {getAuthSettings} from "./server/auth-settings";
import {browserSessionClient,type AuthCookie} from "./server/auth-clients";
import {authCookiePrefix} from "./config/auth";

async function accountResponse(request:NextRequest){
 const settings=getAuthSettings();
 let response=NextResponse.next({request});
 if(settings.mode==="live"&&request.cookies.getAll().some(c=>authCookiePrefix(c.name))){
  try{
   const pending=new Map<string,AuthCookie>();
   const auth=browserSessionClient(settings,{
    getAll:()=>request.cookies.getAll(),
    setAll:values=>{
     for(const cookie of values){pending.set(cookie.name,cookie);request.cookies.set(cookie.name,cookie.value)}
     response=NextResponse.next({request});
     for(const {name,value,options} of pending.values())response.cookies.set(name,value,{...options,httpOnly:true,secure:settings.secure,sameSite:"lax",path:"/"});
    }
   });
   // Never authorize from getSession; this only refreshes storage before the page verifies user.
   await auth.getUser();
  }catch{/* account page independently fails closed */}
 }
 response.headers.set("Cache-Control","private, no-store");
 response.headers.set("Referrer-Policy","no-referrer");
 return response;
}
export async function proxy(request: NextRequest) {
  const path=request.nextUrl.pathname;
  if(path.startsWith("/s/")){const response=NextResponse.next();response.headers.set("Cache-Control","private, no-store");response.headers.set("Referrer-Policy","no-referrer");return response;}
  if(localeFromPath(path)&&(["/account","/admin","/workspace"].includes(stripLocale(path))||stripLocale(path).startsWith("/workspace/")))return accountResponse(request);
  if(!isPublicPath(path)){
    // A nested path with an unsupported locale can bypass the global fallback
    // under locale-specific root layouts. Route it internally to the same neutral 404.
    // The address bar and real HTTP status are preserved; never rewrite recognized locale paths.
    if(!localeFromPath(path)&&path.split("/").filter(Boolean).length>1){
      const missing=request.nextUrl.clone();
      missing.pathname="/__missing";
      return NextResponse.rewrite(missing);
    }
    return NextResponse.next();
  }
  const locale=preferredLocale(request.cookies.get(languageCookie)?.value);
  const url=request.nextUrl.clone();
  url.pathname=localizedPath(locale,path);
  // Preserve query and avoid shared-cache reuse of a cookie-dependent redirect.
  const response=NextResponse.redirect(url,307);
  response.headers.set("Cache-Control","private, no-store");
  response.headers.set("Vary","Cookie");
  return response;
}
export const config = { matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\..*).*)"] };
