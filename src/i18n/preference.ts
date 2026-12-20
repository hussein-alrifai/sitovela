import { defaultLocale,isLocale,type Locale } from "./routing";
export const languageCookie="sitovela-locale";
export const languageCookieMaxAge=60*60*24*365;
export function preferredLocale(cookie:unknown):Locale {return isLocale(cookie)?cookie:defaultLocale;}
/** Functional preference only; no identifier or personal data. Cookie is host-only. */
export function languageCookieValue(locale:Locale,secure:boolean):string {
 if(!isLocale(locale))throw new Error("Unsupported locale");
 return `${languageCookie}=${locale}; Path=/; Max-Age=${languageCookieMaxAge}; SameSite=Lax${secure?"; Secure":""}`;
}
/** Called only in response to a deliberate user action in the browser. */
export function writeLanguagePreference(locale:Locale,documentRef:Pick<Document,"cookie">,secure:boolean):void {
 documentRef.cookie=languageCookieValue(locale,secure);
}
