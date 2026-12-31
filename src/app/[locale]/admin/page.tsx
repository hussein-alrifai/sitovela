import {cookies} from "next/headers";
import {getTranslations,getMessages,setRequestLocale} from "next-intl/server";
import {NextIntlClientProvider} from "next-intl";
import {notFound,redirect} from "next/navigation";
import {ShieldCheck,LockKeyhole} from "lucide-react";
import {isLocale} from "@/i18n/routing";
import {getAuthSettings} from "@/server/auth-settings";
import {authCookiePrefix} from "@/config/auth";
import {browserDataClient} from "@/server/auth-clients";
import {adminEnabled,adminGate,adminPorts,readAdminOverview} from "@/server/admin-intake";
import {Link} from "@/i18n/navigation";
import {releaseEnabled} from "@/server/release-settings";
import {growthEnabled} from "@/server/growth-settings";
import {operationsEnabled} from "@/server/operations-settings";
import {AdminPanel} from "@/components/admin-panel";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"SitoConTe — Administration",robots:{index:false,follow:false},referrer:"no-referrer"};
type Props={params:Promise<{locale:string}>};
export default async function AdminPage({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const settings=getAuthSettings();if(settings.mode!=="live"||!adminEnabled(settings))notFound();
 const jar=await cookies();if(!jar.getAll().some(c=>authCookiePrefix(c.name)))redirect("/"+locale+"/login?reason=account");
 const ports=adminPorts(browserDataClient(settings,{getAll:()=>jar.getAll(),setAll:()=>{}}));
 const gate=await adminGate(ports);if(gate==="not_authenticated")redirect("/"+locale+"/login?reason=account");
 if(gate==="denied")notFound();
 const t=await getTranslations("admin");
 if(gate!=="allowed")return <main id="main-content" className="shell admin-locked"><LockKeyhole size={32}/><h1>{t(gate==="step_up"?"stepUp":"unavailable")}</h1><p>{t(gate==="step_up"?"stepUpBody":"unavailableBody")}</p><Link className="button button-primary" href="/account">{t("account")}</Link></main>;
 const initial=await readAdminOverview(ports),messages=await getMessages({locale});
 return <main id="main-content" className="admin-console">
  <header className="admin-stage"><div className="shell admin-stage-inner"><div><p className="auth-kicker"><ShieldCheck size={18}/>{t("verified")}</p><h1>{t("title")}</h1><p>{t("subtitle")}</p></div><Link prefetch={false} href="/account" className="button admin-back">{t("account")}</Link></div></header>
  {operationsEnabled(settings)&&<div className="shell" style={{paddingBlock:12}}><Link className="button button-secondary" href="/admin/operations">{locale==="it"?"Operazioni fondatore":"Founder operations"}</Link></div>}{growthEnabled(settings)&&<div className="shell" style={{paddingBlock:12}}><Link className="button button-secondary" href="/admin/support">{locale==="it"?"Assistenza":"Support desk"}</Link></div>}{releaseEnabled(settings)&&<div className="shell" style={{paddingBlock:12}}><Link className="button button-secondary" href="/admin/release">{locale==="it"?"Centro controllo rilascio":"Release control centre"}</Link> <Link className="button button-secondary" href="/admin/qa">{locale==="it"?"Centro verifica sito":"Website validation centre"}</Link> <Link className="button button-secondary" href="/admin/launch">{locale==="it"?"Revisione lancio":"Launch review"}</Link></div>}<NextIntlClientProvider locale={locale} messages={{admin:messages.admin}}><AdminPanel initial={initial} locale={locale}/></NextIntlClientProvider>
 </main>;
}
