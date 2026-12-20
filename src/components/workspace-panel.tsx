"use client";
import {useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {useTranslations} from "next-intl";
import {Building2,Globe2,Plus,LockKeyhole,Info,CheckCircle2} from "lucide-react";
import {workspaceRequestSchema,workspaceResults,previewDraftLimit,type WorkspaceSnapshot,type WorkspaceRequest,type WorkspaceResult} from "@/config/workspaces";
import type {Locale} from "@/i18n/routing";
import {useHydrated} from "./auth-form";
async function sendWorkspace(payload:WorkspaceRequest):Promise<WorkspaceResult>{
 const parsed=workspaceRequestSchema.safeParse(payload);if(!parsed.success)return "invalid";
 try{
  const response=await fetch("/api/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(parsed.data),cache:"no-store",signal:AbortSignal.timeout(24000)});
  const data=await response.json();return (workspaceResults as readonly string[]).includes(data?.status)?data.status:"unavailable";
 }catch{return "unavailable"}
}
export function WorkspacePanel({locale,snapshot,suggestedName}:{locale:Locale;snapshot:WorkspaceSnapshot;suggestedName:string}){
 const t=useTranslations("workspace"),router=useRouter(),hydrated=useHydrated();
 const [name,setName]=useState(suggestedName),[siteName,setSiteName]=useState(""),[siteLocale,setSiteLocale]=useState<Locale>("it"),[busy,setBusy]=useState(false),[result,setResult]=useState<WorkspaceResult|null>(null);
 const lock=useRef(false),requestId=useRef<string|null>(null);
 const success=result==="workspace_created"||result==="website_created";
 function editSite(){requestId.current=null;setResult(null)}
 async function submit(input:WorkspaceRequest){
  if(!hydrated||lock.current)return;lock.current=true;setBusy(true);setResult(null);
  try{
   const outcome=await sendWorkspace(input);if(outcome==="not_authenticated"){window.location.replace("/"+locale+"/login?reason=account");return}
   setResult(outcome);
   if(outcome==="workspace_created"||outcome==="website_created"){
    if(outcome==="website_created"){requestId.current=null;setSiteName("")}
    router.refresh();
   }
  }finally{lock.current=false;setBusy(false)}
 }
 return <section className="account-card workspace-panel" aria-labelledby="workspace-title">
  <div className="workspace-heading"><div className="workspace-mark"><Building2 size={23}/></div><div><h2 id="workspace-title">{t("title")}</h2><p>{t("description")}</p></div></div>
  {snapshot.kind!=="ready"?<div className="auth-notice" data-testid="workspace-mode"><Info size={19}/><div><strong>{t(snapshot.kind==="disabled"?"disabledTitle":"unavailableTitle")}</strong><p>{t(snapshot.kind==="disabled"?"disabledBody":"unavailableBody")}</p></div></div>:
  !snapshot.workspace?<form method="post" action="/api/workspace" onSubmit={e=>{e.preventDefault();void submit({operation:"create_workspace",name})}}><fieldset disabled={busy||!hydrated} className="auth-form-fields">
   <label className="auth-field">{t("businessName")}<input name="name" value={name} onChange={e=>{setName(e.target.value);setResult(null)}} required maxLength={120}/></label>
   <button type="submit" className="button button-primary"><Plus size={18}/>{busy?t("working"):t("createWorkspace")}</button>
  </fieldset></form>:<>
   <div className="workspace-summary" data-testid="workspace-summary"><span className="workspace-dot"/><div><strong>{snapshot.workspace.name}</strong><p>{t("owner")}</p></div><span className="workspace-private"><LockKeyhole size={15}/>{t("private")}</span></div>
   <div className="workspace-site-heading"><h3>{t("sites")}</h3><span>{t("count",{count:snapshot.websites.length,max:previewDraftLimit})}</span></div>
   {snapshot.websites.length?<ul className="workspace-site-list">{snapshot.websites.map(site=><li key={site.id} data-testid="website-draft"><div className="workspace-mark workspace-site-mark"><Globe2 size={20}/></div><div className="workspace-site-text"><strong>{site.name}</strong><span>{site.default_locale==="it"?t("italian"):t("english")}</span></div><span className="workspace-draft">{t("draft")}</span></li>)}</ul>:<p className="workspace-empty">{t("empty")}</p>}
   {snapshot.websites.length<previewDraftLimit?<form method="post" action="/api/workspace" onSubmit={e=>{e.preventDefault();if(!requestId.current)requestId.current=crypto.randomUUID();void submit({operation:"create_website",workspaceId:snapshot.workspace!.id,requestId:requestId.current,name:siteName,defaultLocale:siteLocale})}}><fieldset disabled={busy||!hydrated} className="auth-form-fields">
    <label className="auth-field">{t("websiteName")}<input name="name" value={siteName} onChange={e=>{setSiteName(e.target.value);editSite()}} required maxLength={120}/></label>
    <label className="auth-field">{t("language")}<select name="defaultLocale" value={siteLocale} onChange={e=>{setSiteLocale(e.target.value as Locale);editSite()}}><option value="it">{t("italian")}</option><option value="en">{t("english")}</option></select></label>
    <button type="submit" className="button button-primary"><Plus size={18}/>{busy?t("working"):t("createDraft")}</button>
   </fieldset></form>:<p className="auth-help">{t("limitReached")}</p>}
  </>}
  {result&&<div className={success?"auth-success":"auth-error"} role={success?"status":"alert"}>{success&&<CheckCircle2 size={18}/>} {t(`results.${result}`)}</div>}
  <p className="auth-help">{t("scope")}</p>
 </section>
}
