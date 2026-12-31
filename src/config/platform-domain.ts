import {parseSiteOrigin} from "../i18n/site-origin";
export const platformOrigin="https://sitoconte.com";
export const legacyPlatformHosts=["sitovela.vercel.app","www.sitoconte.com"] as const;
export function isPlatformHost(host:string){return host==="sitoconte.com"||legacyPlatformHosts.some(h=>h===host)}
/** Only navigation to explicitly known old platform hosts, after the operator switches both origins. */
export function platformRedirect(host:string,method:string,pathname:string,search:string,env:Record<string,string|undefined>=process.env):URL|null{
 if(!legacyPlatformHosts.some(h=>h===host.toLowerCase())||!["GET","HEAD"].includes(method))return null;
 if(!pathname.startsWith("/")||pathname.startsWith("/api/")||pathname==="/api")return null;
 try{
  if(parseSiteOrigin(env.SITE_ORIGIN)!==platformOrigin||parseSiteOrigin(env.AUTH_ALLOWED_ORIGIN)!==platformOrigin)return null;
  const target=new URL(platformOrigin);target.pathname=pathname;target.search=search;return target;
 }catch{return null}
}
