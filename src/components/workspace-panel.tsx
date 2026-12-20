"use client";
import {useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {useTranslations} from "next-intl";
import {Building2,Globe2,Plus,LockKeyhole,Info,CheckCircle2,Users,ShieldCheck} from "lucide-react";
import {workspaceRequestSchema,workspaceResults,previewDraftLimit,memberRoles,type WorkspaceSnapshot,type WorkspaceRequest,type WorkspaceResult,type MemberRole} from "@/config/workspaces";
import type {Locale} from "@/i18n/routing";
import {useHydrated} from "./auth-form";
import {MfaPanel} from "./mfa-panel";
async function sendWorkspace(payload:WorkspaceRequest):Promise<{status:WorkspaceResult;code?:string}>{
 const parsed=workspaceRequestSchema.safeParse(payload);if(!parsed.success)return {status:"invalid"};
 try{const response=await fetch("/api/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(parsed.data),cache:"no-store",signal:AbortSignal.timeout(24000)});const data=await response.json();if(!(workspaceResults as readonly string[]).includes(data?.status))return {status:"unavailable"};if(data.status==="invitation_created")return typeof data.code==="string"&&/^[0-9a-f]{64}$/.test(data.code)?{status:data.status,code:data.code}:{status:"unavailable"};return {status:data.status};}catch{return {status:"unavailable"}}
}
export function WorkspacePanel({locale,snapshot,suggestedName}:{locale:Locale;snapshot:WorkspaceSnapshot;suggestedName:string}){
 const t=useTranslations("workspace"),router=useRouter(),hydrated=useHydrated();
 const [name,setName]=useState(suggestedName),[siteName,setSiteName]=useState(""),[siteLocale,setSiteLocale]=useState<Locale>("it"),[busy,setBusy]=useState(false),[result,setResult]=useState<WorkspaceResult|null>(null),[selected,setSelected]=useState(""),[inviteEmail,setInviteEmail]=useState(""),[inviteRole,setInviteRole]=useState<MemberRole>("content_editor"),[inviteCode,setInviteCode]=useState(""),[acceptCode,setAcceptCode]=useState("");
 const lock=useRef(false),requestId=useRef<string|null>(null);
 const success=!!result&&["workspace_created","website_created","invitation_created","invitation_accepted","member_updated","invitation_revoked"].includes(result);
 const workspace=snapshot.kind==="ready"?(snapshot.workspaces.find(w=>w.id===selected)??snapshot.workspaces[0]):undefined;
 const own=snapshot.kind==="ready"&&snapshot.workspaces.some(w=>w.role==="owner");
 const usableRoles=memberRoles.filter(r=>r!=="employee"||workspace?.limits.booking).filter(r=>r!=="store_manager"||workspace?.limits.commerce);
 const chosenRole=usableRoles.includes(inviteRole)?inviteRole:"content_editor";
 function editSite(){requestId.current=null;setResult(null)}
 async function submit(input:WorkspaceRequest){
  if(!hydrated||lock.current)return;lock.current=true;setBusy(true);setResult(null);setInviteCode("");
  try{const outcome=await sendWorkspace(input);if(outcome.status==="not_authenticated"){window.location.replace("/"+locale+"/login?reason=account");return}
   setResult(outcome.status);if(["workspace_created","website_created","invitation_created","invitation_accepted","member_updated","invitation_revoked"].includes(outcome.status)){
    if(outcome.status==="website_created"){requestId.current=null;setSiteName("")}
    if(outcome.status==="invitation_created"){setInviteCode(outcome.code??"");setInviteEmail("")}
    if(outcome.status==="invitation_accepted")setAcceptCode("");router.refresh();
   }
  }finally{lock.current=false;setBusy(false)}
 }
 return <section className="account-card workspace-panel" aria-labelledby="workspace-title">
  <div className="workspace-heading"><div className="workspace-mark"><Building2 size={23}/></div><div><h2 id="workspace-title">{t("title")}</h2><p>{t("description")}</p></div></div>
  {snapshot.kind!=="ready"?<div className="auth-notice" data-testid="workspace-mode"><Info size={19}/><div><strong>{t(snapshot.kind==="disabled"?"disabledTitle":"unavailableTitle")}</strong><p>{t(snapshot.kind==="disabled"?"disabledBody":"unavailableBody")}</p></div></div>:<>
   <MfaPanel aal2={snapshot.aal2} locale={locale} hydrated={hydrated}/>
   {snapshot.platform_role&&<div className="auth-notice"><ShieldCheck size={19}/><p>{t("platform",{role:t(`roles.${snapshot.platform_role}`)})} {t(snapshot.platform_privileged?"platformReady":"platformLocked")}</p></div>}
   {snapshot.workspaces.length>1&&<label className="auth-field">{t("chooseWorkspace")}<select disabled={busy} value={workspace?.id??""} onChange={e=>{setSelected(e.target.value);setInviteCode("");editSite();setSiteName("")}}>{snapshot.workspaces.map(w=><option key={w.id} value={w.id}>{w.name} — {t(`roles.${w.role}`)}</option>)}</select></label>}
   {!own&&<form method="post" action="/api/workspace" onSubmit={e=>{e.preventDefault();void submit({operation:"create_workspace",name})}}><fieldset disabled={busy||!hydrated} className="auth-form-fields"><label className="auth-field">{t("businessName")}<input name="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={120}/></label><button type="submit" className="button button-primary"><Plus size={18}/>{t("createWorkspace")}</button></fieldset></form>}
   {workspace&&<>
    <div className="workspace-summary" data-testid="workspace-summary"><span className="workspace-dot"/><div><strong>{workspace.name}</strong><p>{t(`roles.${workspace.role}`)}</p></div><span className="workspace-private"><LockKeyhole size={15}/>{t("private")}</span></div>
    <div className="workspace-entitlements"><div className="workspace-site-heading"><h3>{t("planTitle",{plan:t(`plans.${workspace.plan_id}`)})}</h3><span>{t("previewPlan")}</span></div><div className="workspace-limit-grid"><div><strong>{workspace.limits.pages}</strong><span>{t("pages")}</span></div><div><strong>{workspace.limits.site_languages}</strong><span>{t("languages")}</span></div><div><strong>{workspace.limits.storage_mb}</strong><span>{t("storage")}</span></div><div><strong>{workspace.team_used}/{workspace.limits.team_members}</strong><span>{t("seats")}</span></div></div><p className="auth-help">{t("pendingSeats",{count:workspace.pending_count})}</p><div className="workspace-feature-grid">{([['content',workspace.content_access],['booking',workspace.booking_access],['commerce',workspace.commerce_access]] as const).map(([key,allowed])=><div key={key}><span>{t(`features.${key}`)}</span><strong className={allowed?"workspace-feature-yes":"workspace-feature-no"}>{t(allowed?"eligible":"restricted")}</strong></div>)}</div>{workspace.limits.commerce&&<p className="auth-help">{t("products",{count:workspace.limits.product_limit})}</p>}<p className="auth-help">{t("entitlementNote")}</p></div>
    {workspace.content_access?<><div className="workspace-site-heading"><h3>{t("sites")}</h3><span>{t("count",{count:workspace.websites.length,max:previewDraftLimit})}</span></div>
    {workspace.websites.length?<ul className="workspace-site-list">{workspace.websites.map(site=><li key={site.id} data-testid="website-draft"><div className="workspace-mark workspace-site-mark"><Globe2 size={20}/></div><div className="workspace-site-text"><strong>{site.name}</strong><span>{site.default_locale==="it"?t("italian"):t("english")}</span></div><span className="workspace-draft">{t("draft")}</span></li>)}</ul>:<p className="workspace-empty">{t("empty")}</p>}
    {workspace.can_create&&workspace.websites.length<previewDraftLimit?<form method="post" action="/api/workspace" onSubmit={e=>{e.preventDefault();if(!requestId.current)requestId.current=crypto.randomUUID();void submit({operation:"create_website",workspaceId:workspace.id,requestId:requestId.current,name:siteName,defaultLocale:siteLocale})}}><fieldset disabled={busy||!hydrated} className="auth-form-fields"><label className="auth-field">{t("websiteName")}<input name="name" value={siteName} onChange={e=>{setSiteName(e.target.value);editSite()}} required maxLength={120}/></label><label className="auth-field">{t("language")}<select name="defaultLocale" value={siteLocale} onChange={e=>{setSiteLocale(e.target.value as Locale);editSite()}}><option value="it">{t("italian")}</option><option value="en">{t("english")}</option></select></label><button type="submit" className="button button-primary"><Plus size={18}/>{busy?t("working"):t("createDraft")}</button></fieldset></form>:<p className="auth-help">{t(workspace.websites.length>=previewDraftLimit?"limitReached":"draftRestricted")}</p>}</>:<p className="auth-help">{t("noDraftAccess")}</p>}
    {workspace.role==="owner"&&<div className="workspace-team"><div className="workspace-access-heading"><Users size={20}/><h3>{t("teamTitle")}</h3></div>
    {!workspace.can_manage?<p className="auth-help">{t("teamMfa")}</p>:<>
     <div className="workspace-team-list">{workspace.members.map(m=><div className="workspace-team-row" key={m.user_id}><div><strong>{m.email}</strong><span>{t(`roles.${m.role}`)}</span></div><form onSubmit={e=>{e.preventDefault();const role=new FormData(e.currentTarget).get("role") as MemberRole|"remove";void submit({operation:"manage_member",workspaceId:workspace.id,userId:m.user_id,role})}}><fieldset disabled={busy} className="workspace-role-edit"><select name="role" aria-label={t("changeRole",{email:m.email})} defaultValue={m.role}>{usableRoles.map(r=><option value={r} key={r}>{t(`roles.${r}`)}</option>)}<option value="remove">{t("remove")}</option></select><button className="button button-secondary" type="submit">{t("apply")}</button></fieldset></form></div>)}
     {workspace.invitations.map(i=><div className="workspace-team-row" key={i.id}><div><strong>{i.email}</strong><span>{t(`roles.${i.role}`)} · {t("pending")}</span></div><button type="button" className="button button-secondary" disabled={busy} onClick={()=>void submit({operation:"revoke_invitation",workspaceId:workspace.id,invitationId:i.id})}>{t("revoke")}</button></div>)}</div>
     {workspace.team_used+workspace.pending_count<workspace.limits.team_members?<form method="post" action="/api/workspace" onSubmit={e=>{e.preventDefault();void submit({operation:"invite_member",workspaceId:workspace.id,email:inviteEmail,role:chosenRole})}}><fieldset disabled={busy||!hydrated} className="auth-form-fields"><label className="auth-field">{t("inviteEmail")}<input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} maxLength={254} required/></label><label className="auth-field">{t("inviteRole")}<select value={chosenRole} onChange={e=>setInviteRole(e.target.value as MemberRole)}>{usableRoles.map(r=><option value={r} key={r}>{t(`roles.${r}`)}</option>)}</select></label><button className="button button-primary" type="submit">{t("invite")}</button></fieldset></form>:<p className="auth-help">{t("noSeats")}</p>}
     {inviteCode&&<div className="workspace-code"><p>{t("shareCode")}</p><label className="auth-field">{t("invitationCode")}<input data-testid="invitation-code" readOnly value={inviteCode} autoComplete="off" onFocus={e=>e.currentTarget.select()}/></label><button className="button button-secondary" type="button" onClick={()=>setInviteCode("")}>{t("hideCode")}</button></div>}
    </>}</div>}
   </>}
   <form method="post" action="/api/workspace" onSubmit={e=>{e.preventDefault();void submit({operation:"accept_invitation",code:acceptCode.trim()})}}><fieldset disabled={busy||!hydrated} className="auth-form-fields workspace-join"><label className="auth-field">{t("joinCode")}<input value={acceptCode} onChange={e=>setAcceptCode(e.target.value)} maxLength={64} autoComplete="off" required/></label><button type="submit" className="button button-secondary">{t("join")}</button></fieldset></form>
  </>}
  {result&&<div className={success?"auth-success":"auth-error"} role={success?"status":"alert"}>{success&&<CheckCircle2 size={18}/>} {t(`results.${result}`)}</div>}
  <p className="auth-help">{t("scope")}</p>
 </section>
}
