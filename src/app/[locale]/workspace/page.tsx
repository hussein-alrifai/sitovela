import {workspaceSelection} from "@/config/workspace-dashboard";
import {getTranslations,getMessages,setRequestLocale} from "next-intl/server";
import {NextIntlClientProvider} from "next-intl";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {getAccountProfile} from "@/server/account-session";
import {getWorkspaceSnapshot} from "@/server/workspace-session";
import {getAuthSettings} from "@/server/auth-settings";
import {growthEnabled} from "@/server/growth-settings";
import {operationsEnabled} from "@/server/operations-settings";
import {builderOptions} from "@/server/builder-settings";
import {CustomerWorkspace} from "@/components/customer-workspace";
import {Link} from "@/i18n/navigation";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"SitoConTe — Workspace",robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function WorkspacePage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{workspace?:string|string[]}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 if(!builderOptions(getAuthSettings()).enabled)notFound();
 const profile=await getAccountProfile();if(!profile)redirect("/"+locale+"/login?reason=account");
 const snapshot=await getWorkspaceSnapshot(),t=await getTranslations("builder"),messages=await getMessages({locale});
 const requested=(await searchParams).workspace,selected=workspaceSelection(snapshot,requested);if(snapshot.kind==="ready"&&requested!==undefined&&!selected)notFound();
 return <main id="main-content" className="customer-area"><header className="admin-stage"><div className="shell admin-stage-inner"><div><h1>{t("workspaceTitle")}</h1><p>{t("workspaceSubtitle")}</p></div><Link className="button admin-back" href="/account">{t("account")}</Link></div></header><section className="shell customer-shell"><NextIntlClientProvider locale={locale} messages={{builder:messages.builder}}><CustomerWorkspace key={selected?.id??"no-workspace"} initialWorkspace={selected?.id} snapshot={snapshot} locale={locale} operations={operationsEnabled(getAuthSettings())} growth={growthEnabled(getAuthSettings())}/></NextIntlClientProvider></section></main>;
}
