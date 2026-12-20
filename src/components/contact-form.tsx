"use client";
import {useRef,useState,useSyncExternalStore} from "react";
import {useTranslations} from "next-intl";
import {ArrowRight,CalendarDays,CheckCircle2,FileText,Info,MessageCircle,ShieldCheck} from "lucide-react";
import {leadKinds,leadContext,leadSchema,type LeadKind} from "@/config/leads";
import {calculateEstimate,writeEstimate} from "@/config/pricing";
import {templateDetails} from "@/config/templates";
import {formatCurrency} from "@/i18n/format";
import {Link} from "@/i18n/navigation";
import type {Locale} from "@/i18n/routing";
const subscribe=()=>()=>{};
const client=()=>true;
const server=()=>false;
type FormProps={locale:Locale;initialKind:LeadKind;context:string;mode:"demo"|"live"|"disabled";privacyUrl?:string};
type Receipt={status:"demo"|"received";reference:string};
export function ContactForm({locale,initialKind,context,mode,privacyUrl}:FormProps){
 const t=useTranslations("contact"),p=useTranslations("pricing");
 const hydrated=useSyncExternalStore(subscribe,client,server);
 const [kind,setKind]=useState(initialKind),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null),[receipt,setReceipt]=useState<Receipt|null>(null);
 const [includeEstimate,setIncludeEstimate]=useState(Boolean(context)),[message,setMessage]=useState("");
 const requestId=useRef<string|null>(null),lock=useRef(false),formRef=useRef<HTMLFormElement>(null),feedbackRef=useRef<HTMLDivElement>(null);
 const config=leadContext(new URLSearchParams(context)),estimate=config?calculateEstimate(config):null;
 const money=(amount:number)=>formatCurrency(amount,locale);
 const disabled=!hydrated||mode==="disabled"||busy;
 function changed(){requestId.current=null;setError(null)}
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(disabled||lock.current)return;
  const form=new FormData(event.currentTarget);
  requestId.current??=crypto.randomUUID();
  const data={requestId:requestId.current,locale,kind,name:form.get("name"),email:form.get("email"),business:form.get("business")??"",phone:form.get("phone")??"",message:form.get("message"),context:includeEstimate?context:"",acknowledged:form.get("acknowledged")==="on",website:form.get("website")??""};
  const parsed=leadSchema.safeParse(data);
  if(!parsed.success){setError("invalid");setTimeout(()=>feedbackRef.current?.focus(),0);return}
  lock.current=true;setBusy(true);setError(null);
  try{
   const response=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(parsed.data),signal:AbortSignal.timeout(22000)});
   const result=await response.json();
   if(response.ok&&["demo","received"].includes(result.status)&&typeof result.reference==="string"){
    setReceipt(result);formRef.current?.reset();setMessage("");requestId.current=null;
   }else setError(["limited","invalid","conflict","unavailable","forbidden"].includes(result.status)?result.status:"unavailable");
  }catch{setError("unavailable")}finally{lock.current=false;setBusy(false);setTimeout(()=>feedbackRef.current?.focus(),0)}
 }
 function restart(){setReceipt(null);setError(null);requestId.current=null;setMessage("");setTimeout(()=>formRef.current?.querySelector<HTMLInputElement>("input:not([type=radio])")?.focus(),0)}
 const icons=[MessageCircle,CalendarDays,FileText];
 return <section className="shell contact-content" id="enquiry">
  <div className="contact-layout">
   <div className="contact-main">
    <div className="contact-mode-banner" data-testid="intake-mode"><Info size={20}/><div><strong>{t(mode==="demo"?"demoMode":mode==="disabled"?"disabledMode":"liveMode")}</strong><p>{t(mode==="demo"?"demoNotice":mode==="disabled"?"disabledNotice":"liveNotice")}</p></div></div>
    {receipt?<div ref={feedbackRef} tabIndex={-1} className="contact-success" data-testid="lead-receipt" role="status"><CheckCircle2 size={44}/><h2>{t(receipt.status==="demo"?"demoSuccess":"success")}</h2><p>{t(receipt.status==="demo"?"demoSuccessBody":"successBody")}</p><div className="receipt-code"><span>{t("reference")}</span><strong>{receipt.reference}</strong></div><button className="button button-secondary" onClick={restart} type="button">{t("another")}</button></div>:
     <form className="contact-form" ref={formRef} onSubmit={submit} onChange={changed}>
      <fieldset disabled={disabled} className="contact-form-fields">
       <legend className="contact-form-title">{t("formTitle")}</legend>
       <p className="contact-required">{t("required")}</p>
       <fieldset className="contact-kind-fieldset"><legend>{t("kind")}</legend><div className="contact-types">{leadKinds.map((id,i)=>{const Icon=icons[i];return <label key={id} className={kind===id?"contact-type selected":"contact-type"}><input type="radio" name="kind" checked={kind===id} onChange={()=>setKind(id)}/><Icon size={22} aria-hidden="true"/><strong>{t(id)}</strong><small>{t(id+"Body")}</small></label>})}</div></fieldset>
       <div className="contact-input-grid">
        <label>{t("name")} *<input name="name" autoComplete="name" required maxLength={100} placeholder={mode==="demo"?t("sampleName"):undefined}/></label>
        <label>{t("email")} *<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder={mode==="demo"?"test@example.com":undefined}/></label>
        <label>{t("business")}<input name="business" autoComplete="organization" maxLength={120}/></label>
        <label>{t("phone")}<input name="phone" type="tel" autoComplete="tel" maxLength={35}/></label>
       </div>
       <label className="contact-message">{t(kind==="quote"?"quoteMessage":kind==="demo"?"demoMessage":"message")} *<textarea name="message" rows={6} value={message} onChange={e=>setMessage(e.target.value)} required minLength={10} maxLength={2000} placeholder={t(kind==="quote"?"quotePlaceholder":kind==="demo"?"demoPlaceholder":"messagePlaceholder")}/><span className="contact-length">{message.length}/2000</span></label>
       <div className="contact-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
       {estimate&&<label className="contact-checkbox"><input type="checkbox" checked={includeEstimate} onChange={e=>setIncludeEstimate(e.target.checked)}/><span>{t("includeEstimate")}</span></label>}
       <label className="contact-checkbox"><input name="acknowledged" type="checkbox" required/><span>{mode==="live"?<>{t("privacyAck")} <a href={privacyUrl} target="_blank" rel="noopener noreferrer">{t("privacyNotice")}</a></>:t("demoAck")}</span></label>
       <button className="button button-primary button-lg contact-submit" type="submit">{busy?t("sending"):t(mode==="demo"?"testSend":"send")} <ArrowRight size={18}/></button>
       <p className="contact-form-footnote">{t("notBinding")}</p>
      </fieldset>
      {!hydrated&&<p className="contact-form-footnote">{t("noJs")}</p>}
      {error&&<div className="contact-error" role="alert" ref={feedbackRef} tabIndex={-1}>{t(error)}</div>}
     </form>}
   </div>
   <aside className="contact-aside">
    {estimate&&config&&<div className="contact-estimate-card" data-testid="contact-estimate"><span className="contact-aside-label"><FileText size={17}/>{t("estimate")}</span><h2>{estimate.plan.id[0].toUpperCase()+estimate.plan.id.slice(1)}</h2>{config.template&&<p className="contact-template-name">{t("template",{name:templateDetails[config.template].name})}</p>}<dl><div><dt>{p("billing")}</dt><dd>{p(config.billing)}</dd></div><div><dt>{p("creationTitle")}</dt><dd>{p(config.creation)}</dd></div><div><dt>{p("monthlyCharge")}</dt><dd>{money(estimate.monthlyCharge)}</dd></div><div><dt>{p("annualCharge")}</dt><dd>{money(estimate.annualCharge)}</dd></div><div><dt>{p("oneTimeTotal")}</dt><dd>{money(estimate.oneTime)}</dd></div>{estimate.lines.map(line=><div key={line.id}><dt>{p(`extra.${line.id}.name`)} × {line.quantity}</dt><dd>{line.totalCents===null?p("quote"):money(line.totalCents)+" "+p(line.period==="month"?"perMonth":"once")}</dd></div>)}<div className="contact-estimate-total"><dt>{p("firstYear")}</dt><dd>{money(estimate.firstYear)}</dd></div></dl><p>{t("estimateNote")}</p><Link className="public-text-link" href={"/pricing?"+writeEstimate(new URLSearchParams(),config).toString()+"#configure"}>{t("editEstimate")} <ArrowRight size={16}/></Link></div>}
    <div className="contact-process"><h2>{t("nextTitle")}</h2><ol>{[1,2,3].map(i=><li key={i}><span>{i}</span><div><strong>{t(`step${i}`)}</strong><p>{t(`step${i}Body`)}</p></div></li>)}</ol></div>
    <div className="contact-safety"><ShieldCheck size={23}/><div><strong>{t("safety")}</strong><p>{t("safetyBody")}</p></div></div>
    {!estimate&&<div className="contact-resource-links"><Link href="/templates">{t("browseTemplates")} <ArrowRight size={16}/></Link><Link href="/pricing">{t("browsePricing")} <ArrowRight size={16}/></Link></div>}
   </aside>
  </div>
 </section>;
}
