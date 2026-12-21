import {getAuthSettings} from "@/server/auth-settings";
import {growthEnabled,connectSettings} from "@/server/growth-settings";
import {getAccountProfile} from "@/server/account-session";
import {getWorkspaceSnapshot} from "@/server/workspace-session";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {setRequestLocale} from "next-intl/server";
import {growthModules,type GrowthModule} from "@/config/growth";
import {GrowthPanel} from "@/components/growth-panel";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{workspace?:string;module?:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const auth=getAuthSettings();if(auth.mode!=="live"||!growthEnabled(auth))notFound();
 if(!await getAccountProfile())redirect("/"+locale+"/login?reason=account");
 const q=await searchParams,snapshot=await getWorkspaceSnapshot(),w=snapshot.kind==="ready"?snapshot.workspaces.find(w=>w.id===q.workspace):undefined;
 if(!w||!["owner","business_admin"].includes(w.role))notFound();
 return <GrowthPanel locale={locale} workspace={w} initial={growthModules.includes(q.module as GrowthModule)?q.module as GrowthModule:"orders"} origin={auth.origin} connectEnabled={!!connectSettings()}/>;
}
