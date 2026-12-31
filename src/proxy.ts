import { NextResponse, type NextRequest } from "next/server";
import { languageCookie,preferredLocale } from "./i18n/preference";
import { isPublicPath,localizedPath,localeFromPath,stripLocale } from "./i18n/paths";
import {getAuthSettings} from "./server/auth-settings";
import {browserSessionClient,type AuthCookie} from "./server/auth-clients";
import {publicSiteClient} from "./server/builder-clients";
import {hostnameSchema} from "./config/operations";
import {uid,siteLocales,slugSchema} from "./config/site-builder";
import {resolvePublishedAddress} from "./server/site-alias";
import {platformRedirect} from "./config/platform-domain";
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
  const canonical=platformRedirect(request.headers.get("host")??"",request.method,path,request.nextUrl.search);
  if(canonical){const response=NextResponse.redirect(canonical,307);response.headers.set("Cache-Control","private, no-store");response.headers.set("Referrer-Policy","no-referrer");return response;}
  // Host routing stays off until the operator verifies DNS, Vercel attachment and HTTPS.
  const settings=getAuthSettings();
  if(process.env.CUSTOM_DOMAIN_ROUTING==="live"&&settings.mode==="live"&&process.env.PUBLISH_MODE==="live"){
    const host=(request.headers.get("host")??"").toLowerCase();
    if(host!==new URL(settings.origin).host){
      try{
        if(!hostnameSchema.safeParse(host).success)return new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
        const r=await publicSiteClient(settings).rpc("sitovela_resolve_domain",{p_host:host});
        const d=r.data as {site?:string;locale?:string}|null;
        if(r.error||!d||!uid.safeParse(d.site).success||!["it","en"].includes(d.locale??""))return new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
        const parts=path.split("/").filter(Boolean);
        let lang=d.locale!,slug="home";
        if(parts.length===4&&parts[0]==="s"&&parts[1]===d.site){lang=parts[2];slug=parts[3]}
        else if(parts.length===2){lang=parts[0];slug=parts[1]}
        else if(parts.length!==0)return new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
        if(!(siteLocales as readonly string[]).includes(lang)||!slugSchema.safeParse(slug).success)return new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
        const url=request.nextUrl.clone();url.pathname="/s/"+d.site+"/"+lang+"/"+slug;
        const response=path===url.pathname?NextResponse.next():NextResponse.rewrite(url);
        response.headers.set("Cache-Control","private, no-store");response.headers.set("Referrer-Policy","no-referrer");return response;
      }catch{return new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}})}
    }
  }
  if(path.startsWith("/s/")){
    const entry=path.match(/^\/s\/([a-z0-9-]+)(\/.*)?$/);
    let response=NextResponse.next();
    if(entry&&(request.method==="GET"||request.method==="HEAD")){
      const target=await resolvePublishedAddress(entry[1]);
      if(target){
        const address=target.alias??target.site;
        const suffix=entry[2]??"";
        const url=request.nextUrl.clone();
        if(address!==entry[1]){
          url.pathname="/s/"+address+(suffix==="/"+target.locale+"/home"?"":suffix);
          response=NextResponse.redirect(url,307);
        }else if(!suffix||suffix==="/"){
          url.pathname="/s/"+address+"/"+target.locale+"/home";response=NextResponse.rewrite(url);
        }
      }
    }
    response.headers.set("Cache-Control","private, no-store");response.headers.set("Referrer-Policy","no-referrer");return response;
  }
  if(localeFromPath(path)&&(["/account","/admin","/workspace"].includes(stripLocale(path))||(stripLocale(path).startsWith("/account/")||stripLocale(path).startsWith("/workspace/")||stripLocale(path).startsWith("/admin/"))))return accountResponse(request);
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
