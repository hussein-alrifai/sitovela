import {cookies} from "next/headers";
import {authCookiePrefix} from "@/config/auth";
import type {WorkspaceSnapshot} from "@/config/workspaces";
import {getAuthSettings} from "./auth-settings";
import {browserDataClient} from "./auth-clients";
import {workspaceEnabled,workspacePorts,readWorkspaceSnapshot} from "./workspace-intake";
export async function getWorkspaceSnapshot():Promise<WorkspaceSnapshot>{
 const settings=getAuthSettings();if(settings.mode!=="live"||!workspaceEnabled(settings))return {kind:"disabled"};
 const jar=await cookies();if(!jar.getAll().some(c=>authCookiePrefix(c.name)))return {kind:"unavailable"};
 // The account proxy refreshes cookies before the page reads; this client never writes in an RSC.
 return readWorkspaceSnapshot(workspacePorts(browserDataClient(settings,{getAll:()=>jar.getAll(),setAll:()=>{}})));
}
