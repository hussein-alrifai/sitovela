import {growthEnabled} from "@/server/growth-settings";
import {resolveWorkspaceRoute,workspaceRoute} from "@/config/workspace-route";
import {WorkspaceRouteChoice} from "@/components/workspace-route-choice";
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
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{workspace?:string|string[];module?:string|string[]}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 if(!operationsEnabled(getAuthSettings()))notFound();
 const user=await getAccountProfile();if(!user)redirect("/"+locale+"/login?reason=account");
 const q=await searchParams,snapshot=await getWorkspaceSnapshot();
 const selectedModule=modules.includes(q.module as Module)?q.module as Module:"managed";
 const resolved=resolveWorkspaceRoute(snapshot,q.workspace);
 if(resolved.kind==="forbidden")notFound();
 if(resolved.kind==="redirect")redirect(workspaceRoute(locale,"operations",resolved.workspace.id,selectedModule));
 if(resolved.kind!=="selected")return <WorkspaceRouteChoice locale={locale} section="operations" module={selectedModule} kind={resolved.kind} workspaces={resolved.kind==="choose"?resolved.workspaces:undefined}/>;
 const w=resolved.workspace;
 return <OperationsPanel locale={locale} workspace={w} initial={selectedModule} billingEnabled={!!stripeSettings()} growth={growthEnabled(getAuthSettings())}/>;
}
