"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {z} from "zod";
import {ClipboardCheck,Download,RefreshCw,ShieldCheck} from "lucide-react";
import {Link} from "@/i18n/navigation";
import type {Locale} from "@/i18n/routing";
import {qaCases,qaGroups,qaResponse,qaBuildSchema,qaAttempt,qaSummary,reviewState,type QaScope,type QaOutcome,type QaRecordRequest,type QaRead,type Diagnostics} from "@/config/qa";
type Text=(en:string,it:string)=>string;
const groups:Record<string,[string,string]>={deployment:["Deployment","Distribuzione"],public:["Public website","Sito pubblico"],auth:["Authentication","Autenticazione"],tenants:["Tenants & plans","Clienti e piani"],builder:["Website builder","Editor siti"],operations:["Business operations","Operazioni"],commerce:["Commerce & growth","Commercio e crescita"],providers:["External providers","Provider esterni"],privacy:["Privacy & pilot","Privacy e pilot"],review:["Final review","Revisione finale"]};
const statusLabels:Record<string,[string,string]>={pass:["Passed","Superato"],fail:["Failed","Non superato"],blocked:["Blocked","Bloccato"],untested:["Not tested","Non testato"],configured:["Configured","Configurato"],off:["Off","Disattivato"],incomplete:["Incomplete","Incompleto"],paused:["Paused","Sospeso"],unknown:["Manual check","Verifica manuale"]};
const diagnosticLabels:Record<string,[string,string]>={auth:["Authentication","Autenticazione"],registration:["Registration app gate","Gate registrazione app"],public_actions:["Public test action gate","Gate azioni pubbliche"],workspace:["Workspaces","Aree di lavoro"],admin:["Founder admin","Admin fondatore"],builder:["Editor","Editor"],publish:["Publication","Pubblicazione"],media:["Media storage","Archivio media"],operations:["Business operations","Operazioni"],growth:["Commerce & growth","Commercio e crescita"],release:["Release centre","Centro rilascio"],leads:["Lead intake","Richieste contatto"],billing:["Subscription sandbox","Sandbox abbonamenti"],connect:["Connect sandbox","Sandbox Connect"],booking:["Public booking","Prenotazione pubblica"],checkout:["Test checkout","Checkout test"],analytics:["Optional analytics","Statistiche facoltative"],domain:["Domain routing","Instradamento dominio"],email_delivery:["Actual email delivery","Consegna email reale"],hosting_protection:["Hosting protection","Protezione hosting"],legal_notice:["Development notice settings","Impostazioni informativa test"]};
const guardLabels:Record<string,[string,string]>={catalogue:["Case catalogue","Catalogo casi"],tables_locked:["Private table privileges","Permessi tabelle private"],qa_rpcs_scoped:["QA RPC privileges","Permessi RPC QA"],prior_guards:["Previous migration guards","Controlli precedenti"]};
function label(T:Text,labels:Record<string,[string,string]>,id:string){return labels[id]?T(...labels[id]):id}
async function request(payload:unknown){
 try{
  const r=await fetch("/api/qa",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000),cache:"no-store"});
  const data=await r.json();return {code:r.status,status:typeof data.status==="string"?data.status:"unavailable",reference:r.headers.get("x-request-id")??"",data};
 }catch{return {code:0,status:"unavailable",reference:"",data:null}}
}
export function QaCentre({locale}:{locale:Locale}){
 const T:Text=(e,i)=>locale==="it"?i:e;
 const [data,setData]=useState<QaRead|null>(null),[diagnostics,setDiagnostics]=useState<Diagnostics>([]),[busy,setBusy]=useState(false),[fresh,setFresh]=useState(false),[notice,setNotice]=useState(""),[reference,setReference]=useState("");
 const lock=useRef(false);
 const [requestedScope,setScope]=useState<QaScope>("hosted"),[group,setGroup]=useState("all"),[filter,setFilter]=useState("all"),[query,setQuery]=useState(""),[selected,setSelected]=useState("DEP01");
 const [outcome,setOutcome]=useState<QaOutcome>("pass"),[evidence,setEvidence]=useState(""),[pending,setPending]=useState<QaRecordRequest|null>(null);
 const scope=data?.build==="local-0.60"?"local":requestedScope;
 const refresh=useCallback(async()=>{
  if(lock.current)return;lock.current=true;setBusy(true);setFresh(false);
  try{
   const r=await request({action:"read"}),v=qaResponse.safeParse(r.data);setReference(r.reference);
   if(v.success&&r.code===200){setData(v.data.data);setDiagnostics(v.data.diagnostics);setFresh(true);setNotice("")}
   else {setNotice(r.status);setData(null);setDiagnostics([])}
  }finally{setBusy(false);lock.current=false}
 },[]);
 useEffect(()=>{void refresh()},[refresh]);
 const latest=data?.latest.filter(x=>x.scope===scope)??[];
 const active=qaCases.find(x=>x.id===selected)??qaCases[0],previous=latest.find(x=>x.case_id===active.id);
 const matches=qaCases.filter(c=>(group==="all"||c.group===group)&&(filter==="all"||(latest.find(x=>x.case_id===c.id)?.outcome??"untested")===filter)&&(c.id+" "+c.en+" "+c.it).toLowerCase().includes(query.trim().toLowerCase()));
 const stats=data?qaSummary(data,scope):null;
 const date=(v:string)=>!Number.isFinite(Date.parse(v))?"—":new Intl.DateTimeFormat(locale==="it"?"it-IT":"en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Rome"}).format(new Date(v));
 function choose(id:string){if(pending)return;setSelected(id);setEvidence("");setOutcome("pass")}
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!data||!fresh||lock.current)return;
  const payload=pending??{action:"record",build:data.build,caseId:active.id,scope,outcome,evidence:evidence.trim(),requestId:crypto.randomUUID(),expected:previous?.id??null};
  if(payload.evidence.length<5)return;
  setPending(payload);lock.current=true;setBusy(true);setNotice("");let reload=false;
  try{
   const r=await request(payload);setReference(r.reference);
   if(r.code===200&&r.status==="saved"){setPending(null);setEvidence("");setNotice("saved");reload=true}
   else if(r.code===409){setPending(null);setNotice("conflict");setFresh(false)}
   else if(r.code===400||r.code===403||r.code===413||r.code===415){setPending(null);setNotice(r.status);if(r.code===403)setFresh(false)}
   else setNotice("retry");
  }finally{setBusy(false);lock.current=false}
  if(reload)await refresh();
 }
 function downloadFile(payload:unknown,name:string){
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function download(){
  if(!data||!fresh)return;
  downloadFile({format:"sitovela-qa-manual-evidence-v1",generated_at:new Date().toISOString(),commercialLaunch:false,manual_evidence_only:true,summary:{local:qaSummary(data,"local"),hosted:qaSummary(data,"hosted"),state:reviewState(data,diagnostics)},diagnostics,...data},"sitoconte-qa-"+data.build.slice(0,12)+".json");
 }
 async function archive(build:string){
  if(lock.current||pending||!fresh)return;lock.current=true;setBusy(true);setNotice("");
  try{
   const r=await request({action:"archive",build});setReference(r.reference);
   const v=z.object({status:z.literal("archive"),data:z.object({build:qaBuildSchema,release:z.literal("0.60"),latest:z.array(qaAttempt),history:z.array(qaAttempt)})}).safeParse(r.data);
   if(r.code===200&&v.success&&v.data.data.build===build)downloadFile({format:"sitovela-qa-archive-v1",manual_evidence_only:true,commercialLaunch:false,generated_at:new Date().toISOString(),...v.data.data},"sitoconte-qa-archive-"+build.slice(0,12)+".json");
   else setNotice(r.status);
  }finally{setBusy(false);lock.current=false}
 }
 const noticeText:Record<string,[string,string]>={unavailable:["Could not load current evidence. Check deployment and migration, then refresh.","Impossibile caricare le evidenze. Controlla deploy e migrazione, poi aggiorna."],forbidden:["Founder MFA or permission required. Sign in again.","MFA o permesso fondatore necessario. Accedi nuovamente."],disabled:["QA is disabled in this environment.","QA disabilitato in questo ambiente."],invalid:["Check the selected case and evidence.","Controlla caso selezionato ed evidenza."],conflict:["The build or latest record changed. Refresh and review before recording again.","Build o ultimo record modificato. Aggiorna e verifica prima di registrare."],retry:["The save was not confirmed. Retry the same attempt, or discard and refresh to reconcile.","Salvataggio non confermato. Riprova lo stesso tentativo oppure scarta e aggiorna per verificare."],saved:["Evidence saved.","Evidenza salvata."]};
 return <main className="customer-area" id="main-content"><header className="admin-stage"><div className="shell admin-stage-inner"><div><p className="auth-kicker"><ShieldCheck size={18}/>{T("Founder only · MFA required","Solo fondatore · MFA richiesta")}</p><h1>{T("Website validation centre","Centro verifica sito")}</h1><p>{T("Test and record the current build before launch.","Verifica e registra la build corrente prima del lancio.")}</p></div><Link className="button admin-back" href="/admin/release">{T("Release control centre","Centro controllo rilascio")}</Link></div></header>
 <section className="shell qa-shell" aria-label={T("Validation workspace","Area di verifica")}>
 <div className="qa-actions"><button type="button" className="button button-secondary" disabled={busy||!!pending} onClick={()=>void refresh()}><RefreshCw size={17}/>{T("Refresh","Aggiorna")}</button><button type="button" className="button button-secondary" disabled={!fresh||busy||!!pending} onClick={download}><Download size={17}/>{T("Export evidence JSON","Esporta evidenze JSON")}</button></div>
 <div role="status" className="qa-notice">{busy?T("Working…","Attendere…"):notice?label(T,noticeText,notice)+(reference?" · "+reference.slice(0,8):""):!data?T("Loading evidence…","Caricamento evidenze…"):""}</div>
 {data&&stats&&<>
 <section className="builder-card rc-card"><div className="qa-title-row"><div><h2>{T("Current release","Rilascio corrente")}</h2><p className="qa-break">{T("Build","Build")}: <code>{data.build}</code></p></div><span className="admin-pill">{fresh&&reviewState(data,diagnostics)==="evidence_ready"?T("Ready for founder review","Pronto per revisione fondatore"):T("Not ready for launch","Non pronto al lancio")}</span></div>
 <p>{T("Manual evidence only. A recorded pass is not certification, and nothing here can enable commercial launch or real payments.","Solo evidenze manuali. Un esito positivo non è una certificazione e questa schermata non abilita lancio commerciale o pagamenti reali.")}</p>
 {data.build==="local-0.60"&&<p className="auth-notice">{T("No deployment identity is available. Record local results only. Hosted results need a Git commit and deployment ID from Vercel.","Identità deploy non disponibile. Registra solo risultati locali. Le verifiche online richiedono commit Git e ID deploy Vercel.")}</p>}
 <fieldset className="qa-scope" disabled={busy||!!pending}><legend>{T("Testing environment","Ambiente di test")}</legend><label><input type="radio" name="qa-scope" checked={scope==="local"} onChange={()=>{setScope("local");setEvidence("")}}/> {T("Local / fictional provider","Locale / provider fittizio")}</label><label><input type="radio" name="qa-scope" disabled={data.build==="local-0.60"} checked={scope==="hosted"} onChange={()=>{setScope("hosted");setEvidence("")}}/> {T("Hosted / actual deployment","Online / deploy reale")}</label></fieldset>
 <div className="qa-kpis">{[["pass",stats.passed],["fail",stats.failed],["blocked",stats.blocked],["untested",stats.untested]].map(([key,num])=><div key={key}><small>{label(T,statusLabels,String(key))}</small><strong data-testid={"qa-"+key}>{num}</strong></div>)}</div>
 <progress aria-label={T("Passed cases","Casi superati")} value={stats.passed} max={qaCases.length}/><p>{T("Hosted passes","Casi online superati")}: {qaSummary(data,"hosted").passed}/{qaCases.length} · {T("External evidence","Evidenze esterne")}: {data.external_checks}/10 · {T("Blocking feedback","Feedback bloccanti")}: {data.blocking_feedback} · {T("Open privacy requests","Richieste privacy aperte")}: {data.open_privacy}</p></section>
 <div className="qa-workbench"><section className="builder-card rc-card qa-cases"><h2><ClipboardCheck size={20}/> {T("Test cases","Casi di test")} ({qaCases.length})</h2><div className="qa-filters"><label className="auth-field">{T("Area","Area")}<select value={group} onChange={e=>setGroup(e.target.value)}><option value="all">{T("All areas","Tutte le aree")}</option>{qaGroups.map(g=><option key={g} value={g}>{label(T,groups,g)}</option>)}</select></label><label className="auth-field">{T("Outcome filter","Filtro esito")}<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{T("All","Tutti")}</option>{["untested","pass","fail","blocked"].map(v=><option key={v} value={v}>{label(T,statusLabels,v)}</option>)}</select></label><label className="auth-field qa-search">{T("Search cases","Cerca casi")}<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="DEP01"/></label></div>
 <div className="qa-case-list">{matches.map(c=>{const state=latest.find(x=>x.case_id===c.id)?.outcome??"untested";return <button type="button" disabled={busy||!!pending} className={"qa-case "+(active.id===c.id?"selected":"")} aria-pressed={active.id===c.id} key={c.id} onClick={()=>choose(c.id)}><span><small>{c.id}</small><strong>{T(c.en,c.it)}</strong></span><span className="admin-pill">{label(T,statusLabels,state)}</span></button>})}{!matches.length&&<p>{T("No matching cases.","Nessun caso trovato.")}</p>}</div></section>
 <section className="builder-card rc-card qa-detail" aria-label={T("Selected test case","Caso selezionato")}><h2>{active.id} · {T(active.en,active.it)}</h2><h3>{T("Test steps","Passaggi")}</h3><p>{T(active.steps_en,active.steps_it)}</p><h3>{T("Expected result","Risultato atteso")}</h3><p>{T(active.expected_en,active.expected_it).replaceAll("V0.60","V1.03")}</p>
 {previous&&<div className="qa-last"><strong>{T("Latest recorded result","Ultimo risultato registrato")}: {label(T,statusLabels,previous.outcome)}</strong><small>{date(previous.created_at)}</small><p>{previous.evidence}</p></div>}
 <form className="release-form" onSubmit={save}><fieldset disabled={busy||!fresh}><label className="auth-field release-wide">{T("Actual outcome","Esito reale")}<select disabled={!!pending} value={outcome} onChange={e=>setOutcome(e.target.value as QaOutcome)}>{["pass","fail","blocked"].map(v=><option key={v} value={v}>{label(T,statusLabels,v)}</option>)}</select></label><label className="auth-field release-wide">{T("Evidence / issue reference (no secrets)","Evidenza / riferimento problema (senza segreti)")}<textarea value={evidence} onChange={e=>setEvidence(e.target.value)} disabled={!!pending} rows={5} minLength={5} maxLength={800} required placeholder={T("Device, build, observed result, issue reference","Dispositivo, build, risultato osservato, riferimento problema")}/></label><button className="button button-primary release-wide" type="submit">{pending?T("Retry same attempt","Riprova tentativo"):T("Record result","Registra risultato")}</button></fieldset></form>
 {pending&&<button type="button" className="button button-secondary" disabled={busy} onClick={()=>{setPending(null);void refresh()}}>{T("Discard retry and reconcile","Scarta retry e verifica")}</button>}
 <p className="auth-help">{T("Each retest appends an attempt. A newer fail replaces the latest pass for this build; historical attempts are preserved. Do not paste credentials, emails or personal data.","Ogni retest aggiunge un tentativo. Un nuovo errore sostituisce l'ultimo esito positivo per la build; lo storico resta. Non incollare credenziali, email o dati personali.")}</p></section></div>
 <section className="builder-card rc-card"><h2>{T("Deployment configuration","Configurazione deploy")}</h2><p>{T("Checks configuration shape and prerequisites; not provider connectivity, delivery, DNS, protection or legal approval. Actual connection to the QA database is checked when this screen loads.","Verifica configurazione e prerequisiti; non connettività provider, consegna, DNS, protezione o approvazione legale. Il collegamento QA al database è verificato al caricamento.")}</p><div className="qa-diagnostics">{diagnostics.map(d=><div className="qa-line" key={d.id}><span>{label(T,diagnosticLabels,d.id)}</span><strong>{label(T,statusLabels,d.state)}</strong></div>)}{Object.entries(data.guards).map(([id,ok])=><div className="qa-line" key={id}><span>{label(T,guardLabels,id)}</span><strong>{ok?T("Verified","Verificato"):T("Failed","Non superato")}</strong></div>)}</div></section>
 <section className="builder-card rc-card"><h2>{T("Recent attempts","Tentativi recenti")}</h2><p>{T("Last 60 recorded attempts for this build. Latest outcomes are included for every case.","Ultimi 60 tentativi della build. Esiti più recenti inclusi per tutti i casi.")}</p>{data.history.length?data.history.map(a=><div className="qa-history" key={a.id}><div className="qa-title-row"><strong>{a.case_id} · {a.scope==="local"?T("Local","Locale"):T("Hosted","Online")} · {label(T,statusLabels,a.outcome)}</strong><small>{date(a.created_at)}</small></div><p>{a.evidence}</p></div>):<p>{T("No results recorded yet.","Nessun risultato registrato.")}</p>}</section>
 {data.builds.some(b=>b.build!==data.build)&&<section className="builder-card rc-card"><h2>{T("Earlier build archives","Archivi build precedenti")}</h2><p>{T("Recent 20 builds with evidence. Downloads contain each earlier build’s latest case results and last 60 attempts, not current diagnostics. Earlier passes never count toward this deployment.","Ultime 20 build con evidenze. I download contengono ultimi risultati e 60 tentativi della build precedente, non diagnostica corrente. Gli esiti precedenti non contano per il deploy corrente.")}</p>{data.builds.filter(b=>b.build!==data.build).map(b=><div className="qa-line" key={b.build}><span className="qa-break"><code>{b.build.slice(0,16)}</code> · {b.attempts} {T("attempts","tentativi")} · {date(b.latest_at)}</span><button type="button" className="button button-secondary" disabled={!fresh||busy||!!pending} onClick={()=>void archive(b.build)}>{T("Export archive","Esporta archivio")}</button></div>)}</section>}
 </>}
 </section></main>;
}
