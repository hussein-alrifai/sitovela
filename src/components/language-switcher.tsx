"use client";
import { Suspense,useSyncExternalStore, type MouseEvent, type SyntheticEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { locales,type Locale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/paths";
import { writeLanguagePreference } from "@/i18n/preference";
type Props={locale:Locale;path:string;onNavigate?:()=>void};
const listenHash=(notify:()=>void)=>{
 window.addEventListener("hashchange",notify);window.addEventListener("popstate",notify);
 return()=>{window.removeEventListener("hashchange",notify);window.removeEventListener("popstate",notify);};
};
const getHash=()=>window.location.hash;
const blankHash=()=>"";
function LanguageLinks({locale,path,onNavigate,search="",hash=""}:Props&{search?:string;hash?:string}){
 const t=useTranslations("nav");
 function refreshHref(event:SyntheticEvent<HTMLAnchorElement>,lang:Locale){
  // Next hash-only navigation can use history.pushState without hashchange.
  // Read the live location at activation/focus/pointer so the actual anchor stays accurate.
  event.currentTarget.href=localizedPath(lang,path)+window.location.search+window.location.hash;
 }
 function choose(event:MouseEvent<HTMLAnchorElement>,lang:Locale){
  refreshHref(event,lang);
  if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0&&!event.defaultPrevented){
   writeLanguagePreference(lang,document,window.location.protocol==="https:");
   onNavigate?.();
  }
 }
 // Normal links intentionally perform a document navigation: locale remains explicit and the preference is set first.
 return <div className="language-control" role="group" aria-label={t("language")}>{locales.map(lang=>
  <a key={lang} data-testid={`locale-${lang}`} href={localizedPath(lang,path)+search+hash} hrefLang={lang} lang={lang}
    onPointerDown={e=>refreshHref(e,lang)} onFocus={e=>refreshHref(e,lang)} onContextMenu={e=>refreshHref(e,lang)} onClick={e=>choose(e,lang)}
    aria-label={lang==="it"?"IT — Italiano":"EN — English"} aria-current={lang===locale?"true":undefined} className={lang===locale?"selected":undefined}>{lang.toUpperCase()}</a>
 )}</div>;
}
function CurrentLanguageLinks(props:Props){
 const query=useSearchParams();
 const hash=useSyncExternalStore(listenHash,getHash,blankHash);
 const search=query.toString();
 return <LanguageLinks {...props} search={search?"?"+search:""} hash={hash}/>;
}
export function LanguageSwitcher(props:Props){
 return <Suspense fallback={<LanguageLinks {...props}/>}><CurrentLanguageLinks {...props}/></Suspense>;
}
