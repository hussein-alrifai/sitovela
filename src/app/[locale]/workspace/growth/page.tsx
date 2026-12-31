import {resolveWorkspaceRoute,workspaceRoute} from "@/config/workspace-route";
import {WorkspaceRouteChoice} from "@/components/workspace-route-choice";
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
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{workspace?:string|string[];module?:string|string[]}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const auth=getAuthSettings();if(auth.mode!=="live"||!growthEnabled(auth))notFound();
 if(!await getAccountProfile())redirect("/"+locale+"/login?reason=account");
 const q=await searchParams,snapshot=await getWorkspaceSnapshot();
 const selectedModule=growthModules.includes(q.module as GrowthModule)?q.module as GrowthModule:"orders";
 const resolved=resolveWorkspaceRoute(snapshot,q.workspace);
 if(resolved.kind==="forbidden")notFound();
 if(resolved.kind==="redirect")redirect(workspaceRoute(locale,"growth",resolved.workspace.id,selectedModule));
 if(resolved.kind!=="selected")return <WorkspaceRouteChoice locale={locale} section="growth" module={selectedModule} kind={resolved.kind} workspaces={resolved.kind==="choose"?resolved.workspaces:undefined}/>;
 const w=resolved.workspace;
 return <GrowthPanel locale={locale} workspace={w} initial={selectedModule} origin={auth.origin} connectEnabled={!!connectSettings()}/>;
}
