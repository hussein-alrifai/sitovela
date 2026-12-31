import type {AccessWorkspace} from "@/config/workspaces";
import {workspaceRoute} from "@/config/workspace-route";
import Link from "next/link";
export function WorkspaceRouteChoice({locale,section,module,kind,workspaces=[]}:{locale:string;section:"operations"|"growth";module:string;kind:"choose"|"empty"|"unavailable";workspaces?:AccessWorkspace[]}){
 const T=(en:string,it:string)=>locale==="it"?it:en;
 return <main className="customer-area" id="main-content"><header className="admin-stage"><div className="shell admin-stage-inner"><h1>{section==="operations"?T("Business operations","Gestione operativa"):T("Commerce, content & growth","Commercio, contenuti e crescita")}</h1><Link className="button admin-back" href={"/"+locale+"/workspace"}>{T("Workspace","Area di lavoro")}</Link></div></header><section className="shell customer-shell"><div className="builder-card">
 <h2>{kind==="choose"?T("Choose a workspace","Scegli un'area di lavoro"):kind==="empty"?T("No eligible workspace","Nessuna area di lavoro disponibile"):T("Workspace unavailable","Area di lavoro non disponibile")}</h2>
 <p>{kind==="choose"?T("Select the business you want to manage.","Seleziona l'attività da gestire."):kind==="empty"?T("Open your workspace to create a business or request administrator access.","Apri l'area di lavoro per creare un'attività o richiedere l'accesso amministratore."):T("Your workspace could not be loaded. Return to your workspace or try again.","Impossibile caricare l'area di lavoro. Torna all'area di lavoro o riprova.")}</p>
 {kind==="choose"&&workspaces.map(w=><div key={w.id}><Link className="button button-secondary" href={workspaceRoute(locale,section,w.id,module)}>{w.name}</Link></div>)}
 <Link className="button button-primary" href={"/"+locale+"/workspace"}>{T("Open workspace","Apri area di lavoro")}</Link></div></section></main>;
}
