import {NextIntlClientProvider} from "next-intl";
import {getMessages,getTranslations,setRequestLocale} from "next-intl/server";
import {notFound} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {localizedMetadata} from "@/i18n/metadata";
import {registrationOpen} from "@/server/preview-controls";
import {getAuthSettings} from "@/server/auth-settings";
import {Breadcrumbs} from "@/components/public-content";
import {SiteFooter} from "@/components/site-footer";
import {AuthForm} from "@/components/auth-form";
import {ShieldCheck,Check,LockKeyhole} from "lucide-react";
import type {AuthPage as Page} from "@/config/auth";

export async function authMetadata(locale:string,page:Page){
 if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"auth"});
 return localizedMetadata(locale,"/"+page,t(`pages.${page}.title`),t(`pages.${page}.description`));
}
export async function AuthPage({locale,page,required=false,localLogout=false}:{locale:string;page:Page;required?:boolean;localLogout?:boolean}){
 if(!isLocale(locale))notFound();setRequestLocale(locale);
 const t=await getTranslations("auth"),pub=await getTranslations("public"),nav=await getTranslations("nav");
 const settings=getAuthSettings(),messages=await getMessages({locale});
 let privacyUrl=settings.mode==="live"?settings.privacyUrl:undefined;
 if(settings.mode==="live"&&privacyUrl){const p=new URL(privacyUrl);if(p.origin===settings.origin&&/^\/(it|en)\/privacy\/?$/.test(p.pathname))privacyUrl=settings.origin+"/"+locale+"/privacy";}
 return <><main id="main-content" className="auth-page">
  <Breadcrumbs label={pub("labels.breadcrumb")} items={[{label:nav("home"),href:"/"},{label:t(`pages.${page}.title`)}]}/>
  <div className="shell auth-layout">
   <aside className="auth-aside">
    <div className="auth-brandmark"><LockKeyhole size={28}/></div>
    <p className="auth-kicker">{t("secureAccess")}</p>
    <h1>{t(`pages.${page}.headline`)}</h1>
    <p>{t(`pages.${page}.description`)}</p>
    <div className="auth-aside-rule"/>
    <div className="auth-benefits">{["benefit1","benefit2","benefit3"].map(key=><div key={key}><Check size={18}/><span>{t(key)}</span></div>)}</div>
    <div className="auth-aside-note"><ShieldCheck size={22}/><span>{t("scope")}</span></div>
   </aside>
   <div className="auth-panel">
    <NextIntlClientProvider locale={locale} messages={{auth:messages.auth}}><AuthForm key={locale+":"+page} locale={locale} page={page} mode={settings.mode} registrationPaused={page==="register"&&!registrationOpen()} required={required} localLogout={localLogout} privacyUrl={privacyUrl}/></NextIntlClientProvider>
   </div>
  </div>
 </main><SiteFooter/></>;
}
