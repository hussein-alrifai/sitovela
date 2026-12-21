import {NextIntlClientProvider} from "next-intl";
import {getMessages,getTranslations,setRequestLocale} from "next-intl/server";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {localizedMetadata} from "@/i18n/metadata";
import {getAccountProfile} from "@/server/account-session";
import {Breadcrumbs} from "@/components/public-content";
import {SiteFooter} from "@/components/site-footer";
import {getWorkspaceSnapshot} from "@/server/workspace-session";
import {WorkspacePanel} from "@/components/workspace-panel";
import {AccountForm} from "@/components/account-form";
import {releaseEnabled} from "@/server/release-settings";
import {builderOptions} from "@/server/builder-settings";
import {adminEnabled} from "@/server/admin-intake";
import {getAuthSettings} from "@/server/auth-settings";
import {Link} from "@/i18n/navigation";
import {ShieldCheck,UserRound} from "lucide-react";
export const dynamic="force-dynamic";
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"auth"});
 return localizedMetadata(locale,"/account",t("accountTitle"),t("accountDescription"));
}
export default async function AccountPage({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const profile=await getAccountProfile();if(!profile)redirect("/"+locale+"/login?reason=account");
 const t=await getTranslations("auth"),pub=await getTranslations("public"),nav=await getTranslations("nav");
 const messages=await getMessages({locale}),snapshot=await getWorkspaceSnapshot(),admin=await getTranslations("admin"),builder=await getTranslations("builder");
 return <><main id="main-content" className="account-page">
 <Breadcrumbs label={pub("labels.breadcrumb")} items={[{label:nav("home"),href:"/"},{label:t("accountTitle")}]}/>
 <header className="account-stage"><div className="shell"><p className="auth-kicker"><ShieldCheck size={18}/>{t("verifiedAccount")}</p><h1>{profile.name?t("welcomeName",{name:profile.name}):t("welcome")}</h1><p>{t("accountDescription")}</p></div></header>
 <section className="shell account-layout"><aside className="account-identity"><div className="account-avatar"><UserRound size={32}/></div><h2>{profile.name||t("accountTitle")}</h2><p>{profile.email}</p><span className="account-verified"><ShieldCheck size={16}/>{t("verifiedEmail")}</span><div className="account-rule"/><p>{t("accountScope")}</p></aside><NextIntlClientProvider locale={locale} messages={{auth:messages.auth,workspace:messages.workspace}}><div className="account-controls">{adminEnabled(getAuthSettings())&&snapshot.kind==="ready"&&snapshot.platform_role==="super_admin"&&<Link href="/admin" prefetch={false} className="button button-primary"><ShieldCheck size={18}/>{admin("title")}</Link>}{builderOptions(getAuthSettings()).enabled&&snapshot.kind==="ready"&&<Link href="/workspace" prefetch={false} className="button button-primary">{builder("workspaceTitle")}</Link>}{releaseEnabled(getAuthSettings())&&<Link href="/account/privacy" className="button button-secondary" prefetch={false}>{locale==="it"?"Privacy e beta privata":"Privacy & private beta"}</Link>}<WorkspacePanel locale={locale} snapshot={snapshot} suggestedName={profile.business}/><AccountForm locale={locale} profile={profile}/></div></NextIntlClientProvider></section>
 </main><SiteFooter/></>;
}
