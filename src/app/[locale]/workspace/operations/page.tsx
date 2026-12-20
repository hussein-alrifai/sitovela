import {getAuthSettings} from "@/server/auth-settings";
import {operationsEnabled,stripeSettings} from "@/server/operations-settings";
import {getAccountProfile} from "@/server/account-session";
import {getWorkspaceSnapshot} from "@/server/workspace-session";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {setRequestLocale} from "next-intl/server";
import {modules,type Module} from "@/config/operations";
import {OperationsPanel} from "@/components/operations-panel";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{workspace?:string;module?:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 if(!operationsEnabled(getAuthSettings()))notFound();
 const user=await getAccountProfile();if(!user)redirect("/"+locale+"/login?reason=account");
 const q=await searchParams,snapshot=await getWorkspaceSnapshot();
 const w=snapshot.kind==="ready"?snapshot.workspaces.find(w=>w.id===q.workspace):undefined;
 if(!w||!["owner","business_admin"].includes(w.role))notFound();
 const selectedModule=modules.includes(q.module as Module)?q.module as Module:"managed";
 return <OperationsPanel locale={locale} workspace={w} initial={selectedModule} billingEnabled={!!stripeSettings()}/>;
}
