import { templateIds,templateHref } from "../config/templates";
import { serviceIds, serviceHref, solutionIds, solutionHref } from "../config/public";
import { defaultLocale, isLocale, locales, type Locale } from "./routing";

/** Public routes that already exist. Never redirect unknown paths or API/static assets. */
export const publicPaths = ["/","/services","/solutions","/how-it-works","/about","/project","/pricing","/templates","/contact","/login","/register","/verify-email","/forgot-password","/reset-password","/design","/privacy","/cookies","/terms",
  ...serviceIds.map(serviceHref),...solutionIds.map(solutionHref),...templateIds.map(templateHref)] as const;
const publicPathSet = new Set<string>([...publicPaths,"/account","/account/privacy","/admin","/admin/release","/workspace"]);
export function normalizePublicPath(path:string):string {
  return path.length>1&&path.endsWith("/")?path.slice(0,-1):path;
}
export function isPublicPath(path:string):boolean {
  return publicPathSet.has(normalizePublicPath(path));
}
/** Only fixed application-generated pathnames, never a URL or external input. */
export function localizedPath(locale:Locale,path:string):string {
  const clean=normalizePublicPath(path);
  if(!clean.startsWith("/") || clean.startsWith("//") || /[?#\\]/.test(clean)) throw new Error("Expected an internal pathname");
  return `/${locale}${clean==="/"?"":clean}`;
}
export function localeFromPath(path:string):Locale|undefined {
  const candidate=path.split("/")[1];
  return isLocale(candidate)?candidate:undefined;
}
export function stripLocale(path:string):string {
  const locale=localeFromPath(path);
  return locale?(path.slice(locale.length+1)||"/"):path;
}
export function counterpartPath(path:string,target:Locale):string {
  const bare=stripLocale(path);
  return localizedPath(target,bare);
}
export function languageAlternates(path:string):Record<string,string> {
  const entries=Object.fromEntries(locales.map(locale=>[locale,localizedPath(locale,path)]));
  return {...entries,"x-default":localizedPath(defaultLocale,path)};
}
