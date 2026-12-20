"use client";
import {useEffect,useRef,useState} from "react";
import {useTranslations} from "next-intl";
import {Activity,Building2,ChevronLeft,ChevronRight,ClipboardList,Globe2,Inbox,LayoutDashboard,RefreshCw,Search,ShieldCheck,Users,X} from "lucide-react";
import {adminResultSchema,adminRequestSchema,adminSections,leadStatuses,type AdminRead,type AdminRequest,type AdminResult,type AdminSection} from "@/config/admin";
import {planIds} from "@/config/workspaces";
import {useHydrated} from "./auth-form";
import {formatBusinessDateTime,formatNumber} from "@/i18n/format";
import type {Locale} from "@/i18n/routing";
import {Link} from "@/i18n/navigation";
const icons={overview:LayoutDashboard,customers:Users,workspaces:Building2,websites:Globe2,leads:Inbox,audit:ClipboardList};
type Edit={kind:"plan";id:string;name:string;expected:typeof planIds[number]}|{kind:"lead";id:string;name:string;expected:typeof leadStatuses[number]};
async function send(input:AdminRequest):Promise<AdminResult>{
 const valid=adminRequestSchema.safeParse(input);if(!valid.success)return {status:"invalid"};
 try{const response=await fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(valid.data),cache:"no-store",signal:AbortSignal.timeout(24000)});const p=adminResultSchema.safeParse(await response.json());return p.success?p.data:{status:"unavailable"}}catch{return {status:"unavailable"}}
}
export function AdminPanel({initial,locale}:{initial:AdminRead|null;locale:Locale}){
 const t=useTranslations("admin"),hydrated=useHydrated(),lock=useRef(false);
 const [data,setData]=useState(initial),[section,setSection]=useState<AdminSection>("overview"),[query,setQuery]=useState(""),[applied,setApplied]=useState(""),[busy,setBusy]=useState(false),[result,setResult]=useState<AdminResult["status"]|null>(initial?null:"unavailable"),[edit,setEdit]=useState<Edit|null>(null),[choice,setChoice]=useState(""),[reason,setReason]=useState(""),[revoked,setRevoked]=useState(false);
 const editRegion=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(edit)editRegion.current?.focus()},[edit]);
 const date=(v:string|null)=>v?formatBusinessDateTime(new Date(v).toISOString(),locale):"—",num=(v:number)=>formatNumber(v,locale);
 function blocked(r:AdminResult){if(["not_authenticated","forbidden","disabled"].includes(r.status)){setRevoked(true);setData(null);setEdit(null)}}
 async function load(next:AdminSection,search="",page=0,anchor:string|null=null){
  if(lock.current||!hydrated)return;lock.current=true;setBusy(true);setResult(null);setEdit(null);setSection(next);setData(null);
  try{const r=await send({operation:"read",section:next,query:search,page,anchor});if(r.status==="ok"){setData(r.data);setApplied(search);setQuery(search)}else{blocked(r);setResult(r.status)}}finally{lock.current=false;setBusy(false)}
 }
 function openEdit(e:Edit){setEdit(e);setChoice(e.expected);setReason("");setResult(null)}
 async function save(){
  if(!edit||lock.current||!hydrated)return;
  const input=adminRequestSchema.safeParse(edit.kind==="plan"?{operation:"change_plan",id:edit.id,expected:edit.expected,plan:choice,reason}:{operation:"change_lead",id:edit.id,expected:edit.expected,status:choice,reason});
  if(!input.success||choice===edit.expected){setResult("invalid");return}
  lock.current=true;setBusy(true);setResult(null);
  try{const r=await send(input.data);if(r.status==="saved"){
   setEdit(null);setReason("");setResult("saved");const refreshed=await send({operation:"read",section,query:applied,page:data?.page??0,anchor:null});if(refreshed.status==="ok")setData(refreshed.data);else{setData(null);blocked(refreshed);setResult(refreshed.status)}
  }else{blocked(r);setResult(r.status)}}finally{lock.current=false;setBusy(false)}
 }
 const cellId=(v:string)=><code className="admin-id" title={v}>{v}</code>;
 const planLabel=(v:string)=>t("plans."+v);
 const state=(v:string|null)=>v?(planIds.includes(v as typeof planIds[number])?planLabel(v):t("states."+v)):"—";
 const headers=(names:string[])=> <thead><tr>{names.map(n=><th key={n} scope="col">{t("cols."+n)}</th>)}</tr></thead>;
 const table=(head:string[],body:React.ReactNode)=><div className="admin-table-scroll" tabIndex={0} role="region" aria-label={t("sections."+section)}><table className="admin-table">{headers(head)}<tbody>{body}</tbody></table></div>;
 if(revoked)return <section className="shell admin-locked" role="alert"><ShieldCheck size={30}/><h2>{t("results.forbidden")}</h2><p>{t("stepUpBody")}</p><Link className="button button-primary" href="/account">{t("account")}</Link></section>;
 return <div className="shell admin-layout"><aside className="admin-sidebar"><nav aria-label={t("navigation")} className="admin-nav">{adminSections.map(s=>{const Icon=icons[s];return <button key={s} type="button" disabled={!hydrated||busy} aria-current={section===s?"page":undefined} onClick={()=>void load(s)}><Icon size={19}/><span>{t("sections."+s)}</span><ChevronRight size={15}/></button>})}</nav><div className="admin-side-note"><ShieldCheck size={20}/><p>{t("auditNote")}</p></div></aside>
 <section className="admin-content" aria-busy={busy}><div className="admin-section-heading"><div><h2>{t("sections."+section)}</h2><p>{t("descriptions."+section)}</p></div><button className="button button-secondary admin-refresh" type="button" disabled={!hydrated||busy} onClick={()=>void load(section,applied)}><RefreshCw size={17}/>{t("refresh")}</button></div>
 {section!=="overview"&&<form className="admin-search" onSubmit={e=>{e.preventDefault();void load(section,query)}}><label className="auth-field"><span>{t("searchLabel")}</span><input value={query} onChange={e=>setQuery(e.target.value)} maxLength={120} type="search" placeholder={t("searchPlaceholder")} disabled={busy||!hydrated}/></label><button className="button button-primary" type="submit" disabled={busy||!hydrated}><Search size={17}/>{t("search")}</button></form>}
 {result&&<div className={result==="saved"?"auth-success":"auth-error"} role={result==="saved"?"status":"alert"}>{t("results."+result)}</div>}
 {busy&&!data&&<div className="admin-empty" role="status">{t("loading")}</div>}
 {data&&data.section===section&&<div className="admin-data">
 {data.section==="overview"&&<><div className="admin-metrics">
  {([{key:"customers",value:data.summary.customers,Icon:Users},{key:"verifiedCustomers",value:data.summary.verified_customers,Icon:ShieldCheck},{key:"workspaces",value:data.summary.workspaces,Icon:Building2},{key:"websites",value:data.summary.websites,Icon:Globe2},{key:"leads",value:data.summary.leads,Icon:Inbox}] as const).map(({key,value,Icon})=><button type="button" disabled={busy||!hydrated} className="admin-metric" key={key} onClick={()=>void load(key==="verifiedCustomers"?"customers":key)}><Icon size={21}/><span>{t("metrics."+key)}</span><strong>{value===null?"—":num(value)}</strong>{value===null&&<small>{t("leadUnavailable")}</small>}</button>)}
 </div><div className="admin-card"><div className="admin-card-heading"><Activity size={21}/><h3>{t("planMix")}</h3></div><p>{t("planNote")}</p><div className="admin-plan-mix">{planIds.map((p)=><div key={p}><div><strong>{planLabel(p)}</strong><span>{num(data.summary[p])}</span></div><progress max={Math.max(1,data.summary.workspaces)} value={data.summary[p]} aria-label={planLabel(p)}/></div>)}</div><button className="button button-secondary" disabled={!hydrated||busy} onClick={()=>void load("workspaces")}>{t("managePlans")}<ChevronRight size={17}/></button></div><div className="admin-card admin-future"><h3>{t("upcoming")}</h3><p>{t("futureBody")}</p><Link href="/templates" className="button button-secondary">{t("templates")}</Link></div></>}
 {!data.available&&<p className="admin-empty">{t("leadUnavailable")}</p>}
 {data.section!=="overview"&&data.available&&!data.rows.length&&<p className="admin-empty">{t("empty")}</p>}
 {data.section==="customers"&&data.rows.length>0&&table(["email","verified","platformRole","owned","date"],data.rows.map(r=><tr key={r.id}><td><strong>{r.email}</strong>{cellId(r.id)}</td><td><span className="admin-pill">{t(r.verified?"yes":"no")}</span></td><td>{r.platform_role?t("roles."+r.platform_role):"—"}</td><td>{num(r.owned_workspaces)}</td><td>{date(r.created_at)}</td></tr>))}
 {data.section==="workspaces"&&data.rows.length>0&&table(["workspace","owner","plan","seats","drafts","actions"],data.rows.map(r=><tr key={r.id}><td><strong>{r.name}</strong>{cellId(r.id)}</td><td>{r.owner_email??"—"}</td><td><span className="admin-pill">{planLabel(r.plan_id)}</span></td><td>{num(r.reserved_seats)}</td><td>{num(r.drafts)}</td><td><button className="button button-secondary admin-small" disabled={busy||!hydrated} onClick={()=>openEdit({kind:"plan",id:r.id,name:r.name,expected:r.plan_id})}>{t("changePlan")}</button></td></tr>))}
 {data.section==="websites"&&data.rows.length>0&&table(["website","workspace","state","language","date"],data.rows.map(r=><tr key={r.id}><td><strong>{r.name}</strong>{cellId(r.id)}</td><td>{r.workspace_name}{cellId(r.workspace_id)}</td><td><span className="admin-pill">{t("states."+r.state)}</span></td><td>{r.default_locale.toUpperCase()}</td><td>{date(r.created_at)}</td></tr>))}
 {data.section==="leads"&&data.rows.length>0&&<div className="admin-leads">{data.rows.map(r=><article key={r.reference} className="admin-card admin-lead"><div className="admin-lead-heading"><div><h3>{r.name}</h3><p>{r.business||r.email}</p><span className="admin-muted">{date(r.created_at)} · {t("kinds."+r.kind)}</span></div><span className="admin-pill">{state(r.status)}</span></div><details><summary>{t("leadDetails")}</summary><dl><dt>{t("cols.email")}</dt><dd>{r.email}</dd><dt>{t("phone")}</dt><dd>{r.phone||"—"}</dd><dt>{t("cols.language")}</dt><dd>{r.locale.toUpperCase()}</dd><dt>{t("notification")}</dt><dd>{t("notifications."+r.notification_state)}</dd></dl><p className="admin-message">{r.message}</p>{cellId(r.reference)}</details><button className="button button-secondary admin-small" disabled={busy||!hydrated} onClick={()=>openEdit({kind:"lead",id:r.reference,name:r.name,expected:r.status})}>{t("changeStatus")}</button></article>)}</div>}
 {data.section==="audit"&&data.rows.length>0&&table(["event","scope","actor","target","change","date"],data.rows.map(r=><tr key={r.id}><td>{t("events."+r.event)}</td><td>{t("sections."+r.scope)}</td><td>{cellId(r.actor_id)}</td><td>{r.target_id?cellId(r.target_id):"—"}</td><td>{r.before_state&&r.after_state?<><strong>{state(r.before_state)} → {state(r.after_state)}</strong><small>{r.reason}</small></>:"—"}</td><td>{date(r.created_at)}</td></tr>))}
 {data.section!=="overview"&&data.available&&<div className="admin-pager"><button type="button" className="button button-secondary" disabled={busy||!hydrated||data.page===0} onClick={()=>void load(section,applied,data.page-1,data.anchor)}><ChevronLeft size={17}/>{t("previous")}</button><span>{t("page",{number:data.page+1})}</span><button type="button" className="button button-secondary" disabled={busy||!hydrated||!data.more} onClick={()=>void load(section,applied,data.page+1,data.anchor)}>{t("next")}<ChevronRight size={17}/></button></div>}
 </div>}
 {edit&&<div className="admin-edit" ref={editRegion} tabIndex={-1} role="region" aria-labelledby="admin-edit-title"><div className="admin-section-heading"><div><h3 id="admin-edit-title">{t(edit.kind==="plan"?"changePlan":"changeStatus")}</h3><p>{edit.name}</p></div><button className="button button-secondary" type="button" aria-label={t("cancel")} disabled={busy} onClick={()=>{setEdit(null);setResult(null)}}><X size={20}/></button></div><p className="auth-help">{t(edit.kind==="plan"?"planWarning":"leadWarning")}</p><form onSubmit={e=>{e.preventDefault();void save()}}><fieldset disabled={busy||!hydrated} className="auth-form-fields"><label className="auth-field">{t("newValue")}<select value={choice} onChange={e=>setChoice(e.target.value)}>{(edit.kind==="plan"?planIds:leadStatuses).map(v=><option key={v} value={v}>{state(v)}</option>)}</select></label><label className="auth-field">{t("reason")}<input value={reason} onChange={e=>setReason(e.target.value)} minLength={5} maxLength={160} required placeholder={t("reasonPlaceholder")}/></label><button type="submit" className="button button-primary" disabled={choice===edit.expected||reason.trim().length<5}>{t("confirm")}</button></fieldset></form></div>}
 </section></div>
}
