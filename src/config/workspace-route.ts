import type {AccessWorkspace,WorkspaceSnapshot} from "./workspaces";
type RouteResult={kind:"selected";workspace:AccessWorkspace}|{kind:"redirect";workspace:AccessWorkspace}|{kind:"choose";workspaces:AccessWorkspace[]}|{kind:"empty"}|{kind:"unavailable"}|{kind:"forbidden"};
export function resolveWorkspaceRoute(snapshot:WorkspaceSnapshot,requested:string|string[]|undefined):RouteResult{
 if(snapshot.kind!=="ready")return {kind:"unavailable"};
 const eligible=snapshot.workspaces.filter(w=>w.role==="owner"||w.role==="business_admin");
 if(requested!==undefined){
  const workspace=typeof requested==="string"?eligible.find(w=>w.id===requested):undefined;
  return workspace?{kind:"selected",workspace}:{kind:"forbidden"};
 }
 if(eligible.length===1)return {kind:"redirect",workspace:eligible[0]};
 return eligible.length?{kind:"choose",workspaces:eligible}:{kind:"empty"};
}
export function workspaceRoute(locale:string,section:"operations"|"growth",workspace:string,module:string){
 return "/"+locale+"/workspace/"+section+"?"+new URLSearchParams({workspace,module}).toString();
}
