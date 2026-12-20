"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowRight, Check, Clipboard, Info, Layers, Minus, RotateCcw, Sparkles } from "lucide-react";
import { leadHref } from "@/config/leads";
import { templateDetails,templateHref,templatePlan } from "@/config/templates";
import { Link } from "@/i18n/navigation";
import { plans, type PlanId } from "@/config/catalog";
import { calculateEstimate, defaultEstimate, extras, maxQuantity, readEstimate, writeEstimate, type EstimateConfig, type Extra } from "@/config/pricing";
import { formatCurrency, formatNumber, formatStorageMb } from "@/i18n/format";
import type { Locale } from "@/i18n/routing";

const planLabels:Record<PlanId,string>={essential:"Essential",professional:"Professional",business:"Business"};
const updateSearch=(update:(config:EstimateConfig)=>EstimateConfig)=>{
 const url=new URL(window.location.href);
 const result=writeEstimate(url.searchParams,update(readEstimate(url.searchParams)));
 url.search=result.toString();
 window.history.replaceState(null,"",url.pathname+url.search+url.hash);
};
type ViewProps={locale:Locale;config:EstimateConfig;change?:(update:(config:EstimateConfig)=>EstimateConfig)=>void};
export function PricingExperience({locale}:{locale:Locale}){
 const params=useSearchParams();
 return <PricingView locale={locale} config={readEstimate(params)} change={updateSearch}/>;
}
export function PricingFallback({locale}:{locale:Locale}){
 return <PricingView locale={locale} config={defaultEstimate}/>;
}
function PricingView({locale,config,change}:ViewProps){
 const t=useTranslations("pricing"), p=useTranslations("project"),d=useTranslations("landing.pricing");
 const estimate=calculateEstimate(config);
 const money=(cents:number)=>formatCurrency(cents,locale);
 const interactive=!!change;
 const [copyState,setCopyState]=useState<"idle"|"success"|"error">("idle");
 function modify(update:(c:EstimateConfig)=>EstimateConfig){setCopyState("idle");change?.(update);}
 async function copy(){
  try{
   const url=new URL(window.location.origin+window.location.pathname);
   url.search=writeEstimate(new URLSearchParams(),readEstimate(new URLSearchParams(window.location.search))).toString();
   url.hash="configure";
   await navigator.clipboard.writeText(url.href);
   setCopyState("success");
  }catch{setCopyState("error");}
 }
 return <>
  <section className="shell pricing-section price-plans-section" id="plans">
   <div className="pricing-section-heading">
    <div><h2>{t("choosePlan")}</h2><p>{t("annualNote")}</p></div>
    <fieldset className="billing-switch" disabled={!interactive}>
     <legend className="sr-only">{t("billing")}</legend>
     {(["monthly","annual"] as const).map(b=><label key={b} className={config.billing===b?"is-active":""}><input type="radio" name="billing" value={b} checked={config.billing===b} onChange={()=>modify(c=>({...c,billing:b}))}/><span>{t(b)}</span></label>)}
    </fieldset>
   </div>
   {!interactive&&<p className="pricing-notice">{t("staticHint")}</p>}
   <div className="pricing-cards" role="group" aria-label={t("choosePlan")}>
    {plans.map(plan=><article key={plan.id} className={`price-choice${config.plan===plan.id?" is-selected":""}`} data-testid={`pricing-plan-${plan.id}`}>
     <div className="price-choice-top"><h3>{planLabels[plan.id]}</h3>{config.plan===plan.id&&<span className="price-selected"><Check size={14} aria-hidden="true"/>{t("selected")}</span>}</div>
     <p className="price-choice-description">{d(plan.id)}</p>
     <p className="price-choice-total"><strong>{money(config.billing==="annual"?plan.annualCents:plan.monthlyCents)}</strong><span>{t(config.billing==="annual"?"perYear":"perMonth")}</span></p>
     <p className="price-choice-saving">{t("annualSave",{amount:money(plan.monthlyCents*12-plan.annualCents)})}</p>
     <ul className="price-quick-features">{[p("pages",{count:plan.pages}),p("languages",{count:plan.siteLanguages}),p("storage",{amount:formatStorageMb(plan.storageMb,locale)}),p("team",{count:plan.teamMembers}),...(plan.booking?[d("booking")]:[]),...(plan.commerce?[d("commerce",{count:plan.productLimit})]:[])].map(item=><li key={item}><Check size={16} aria-hidden="true"/>{item}</li>)}</ul>
     <div className="price-choice-fees"><span>{t("selfFree",{amount:money(0)})}</span><span>{t("managedFrom",{amount:money(plan.managedSetupCents)})}</span></div>
     <button type="button" className={`button ${config.plan===plan.id?"button-primary":"button-secondary"} button-lg price-select-button`} aria-pressed={config.plan===plan.id} disabled={!interactive} onClick={()=>modify(c=>({...c,plan:plan.id}))}>{t("select",{plan:planLabels[plan.id]})}{config.plan===plan.id?<Check size={18}/>:<ArrowRight size={18}/>}</button>
    </article>)}
   </div>
   <div className="pricing-plan-actions"><a className="public-text-link" href="#compare">{t("compare")} <ArrowDown size={16}/></a><a href="#configure" className="button button-primary button-lg">{t("configure")} <ArrowDown size={17}/></a></div>
  </section>
  <section className="pricing-config-area" id="configure">
   <div className="shell pricing-section">
    <div className="pricing-config-intro"><h2>{t("configTitle")}</h2><p>{t("configDescription")}</p><a className="config-summary-jump" href="#estimate-summary"><span>{t("firstYear")}</span><strong>{money(estimate.firstYear)}</strong><ArrowDown size={16} aria-hidden="true"/></a></div>
    <div className="configuration-grid">
     <div className="config-options">
      <div className="config-plan-strip">
       <div><span className="muted">{t("choosePlan")}</span><strong>{planLabels[config.plan]}</strong></div>
       <label className="config-select-label"><span className="sr-only">{t("choosePlan")}</span><select data-testid="config-plan" value={config.plan} disabled={!interactive} onChange={e=>modify(c=>({...c,plan:e.target.value as PlanId}))}>{plans.map(plan=><option key={plan.id} value={plan.id}>{planLabels[plan.id]}</option>)}</select></label>
       <label className="config-select-label"><span className="sr-only">{t("billing")}</span><select data-testid="config-billing" value={config.billing} disabled={!interactive} onChange={e=>modify(c=>({...c,billing:e.target.value==="annual"?"annual":"monthly"}))}><option value="monthly">{t("monthly")}</option><option value="annual">{t("annual")}</option></select></label>
      </div>
      {config.template&&<div className="pricing-template-context" data-testid="selected-template"><div><span className="muted">{t("selectedTemplate")}</span><strong>{templateDetails[config.template].name}</strong></div><Link href={templateHref(config.template)} className="public-text-link">{t("viewTemplate")} <ArrowRight size={15}/></Link>{plans.findIndex(p=>p.id===config.plan)<plans.findIndex(p=>p.id===templatePlan(config.template!))&&<p>{t("templatePlanWarning")}</p>}</div>}
      <fieldset className="creation-fieldset" disabled={!interactive}>
       <legend>{t("creationTitle")}</legend>
       <div className="creation-choices">{(["self","managed"] as const).map(mode=>{
        const Icon=mode==="self"?Layers:Sparkles;
        return <label key={mode} className={`creation-choice${config.creation===mode?" is-selected":""}`}>
         <div className="creation-top"><Icon size={21} aria-hidden="true"/><input type="radio" name="creation" checked={config.creation===mode} value={mode} onChange={()=>modify(c=>({...c,creation:mode}))}/></div>
         <strong>{t(mode)}</strong><p>{t(`${mode}Description`)}</p><span className="creation-price">{money(mode==="managed"?estimate.plan.managedSetupCents:0)} <small>{t("once")}</small></span>
        </label>;
       })}</div>
      </fieldset>
      <section className="extras-section" aria-labelledby="extras-heading">
       <h3 id="extras-heading">{t("extras")}</h3><p className="extras-description">{t("extrasDescription")}</p>
       {(["once","month","quote"] as const).map(period=><div key={period} className="extra-group">
        <h4>{t(period==="once"?"onceGroup":period==="month"?"monthGroup":"quoteGroup")}</h4>
        <div className="extra-grid">{extras.filter(extra=>extra.period===period).map(extra=><ExtraControl key={extra.id} extra={extra} config={config} locale={locale} interactive={interactive} onChange={n=>modify(c=>({...c,quantities:{...c.quantities,[extra.id]:n}}))}/>)}</div>
        {period!=="quote"&&<p className="extra-hint"><Info size={15} aria-hidden="true"/>{t(period==="once"?"quantityHint":"recurringHint")}</p>}
       </div>)}
      </section>
     </div>
     <aside className="estimate-aside" id="estimate-summary" aria-label={t("summary")}>
      <div className="estimate-card" data-testid="estimate">
       <div className="estimate-heading"><h3>{t("summary")}</h3><span>{planLabels[config.plan]} · {t(config.billing)}{config.template&&` · ${templateDetails[config.template].name}`}</span></div>
       <div className="estimate-recurrence" aria-live="polite" aria-atomic="true">
        {estimate.annualCharge>0&&<div data-testid="estimate-annual"><span>{t("annualCharge")}</span><strong>{money(estimate.annualCharge)} <small>{t("perYear")}</small></strong></div>}
        <div data-testid="estimate-monthly"><span>{t("monthlyCharge")}</span><strong>{money(estimate.monthlyCharge)} <small>{t("perMonth")}</small></strong></div>
        <div className="estimate-one-time" data-testid="estimate-once"><span>{t("oneTimeTotal")}</span><strong>{money(estimate.oneTime)}</strong></div>
        <div className="estimate-first-year" data-testid="estimate-first-year"><span>{t("firstYear")}</span><strong>{money(estimate.firstYear)}</strong></div>
       </div>
       <dl className="estimate-breakdown">
        <div><dt>{t("base")}</dt><dd>{money(config.billing==="annual"?estimate.plan.annualCents:estimate.plan.monthlyCents)} {t(config.billing==="annual"?"perYear":"perMonth")}</dd></div>
        <div><dt>{t("setup")}</dt><dd>{money(estimate.setup)}</dd></div>
        {estimate.lines.map(line=><div key={line.id}><dt>{t(`extra.${line.id}.name`)}{line.quantity>1?` × ${formatNumber(line.quantity,locale)}`:""}</dt><dd>{line.totalCents===null?t("quote"):`${money(line.totalCents)}${line.period==="month"?" "+t("perMonth"):""}`}</dd></div>)}
        <div className="estimate-breakdown-total"><dt>{t("laterYear")}</dt><dd>{money(estimate.subsequentYear)}</dd></div>
       </dl>
       {estimate.quoteRequested&&<p className="quote-notice" data-testid="quote-notice"><Info size={15}/>{t("quoteHint")}</p>}
       <div className="estimate-resources"><h4>{t("effectiveLimits")}</h4><ul><li>{p("pages",{count:estimate.plan.pages})}</li><li>{p("languages",{count:estimate.plan.siteLanguages})}</li><li data-testid="estimate-storage">{p("storage",{amount:formatStorageMb(estimate.storageMb,locale)})}</li><li data-testid="estimate-team">{p("team",{count:estimate.teamMembers})}</li></ul></div>
       <p className="estimate-fineprint">{t("yearHint")}</p><p className="estimate-exclusions">{t("exclusions")}</p>
       <Link href={leadHref("quote",config)} className="button button-primary estimate-quote-link">{t("requestQuote")} <ArrowRight size={17}/></Link>
       <div className="estimate-actions"><button type="button" className="button button-primary" disabled={!interactive} onClick={copy}><Clipboard size={16}/>{t("share")}</button><button type="button" className="button button-ghost" disabled={!interactive} onClick={()=>modify(()=>defaultEstimate)}><RotateCcw size={15}/>{t("reset")}</button></div>
       <p className="estimate-share-note">{t("shareHint")}</p>
       <p role="status" className="estimate-copy-status">{copyState==="success"?t("copied"):copyState==="error"?t("copyFailed"):""}</p>
      </div>
     </aside>
    </div>
   </div>
  </section>
 </>;
}
function ExtraControl({extra,config,locale,interactive,onChange}:{extra:Extra;config:EstimateConfig;locale:Locale;interactive:boolean;onChange:(n:number)=>void}){
 const t=useTranslations("pricing");
 const quantity=config.quantities[extra.id]??0,max=maxQuantity(extra,config.plan),name=t(`extra.${extra.id}.name`);
 const price=extra.cents===null?t("quote"):t("starting",{amount:formatCurrency(extra.cents,locale)})+(extra.period==="month"?" "+t("perMonth"):"");
 const disabled=!interactive||max===0;
 return <article className={`extra-card${quantity?" extra-selected":""}${max===0?" extra-unavailable":""}`} data-testid={`extra-${extra.id}`}>
  <div className="extra-card-copy"><h5>{name}</h5><p>{t(`extra.${extra.id}.description`)}</p></div>
  <div className="extra-card-controls"><span className="extra-price">{price}</span>
   {max>1?<select aria-label={t("quantity",{service:name})} disabled={disabled} value={quantity} onChange={e=>onChange(Number(e.target.value))}>{Array.from({length:max+1},(_,n)=><option key={n} value={n}>{formatNumber(n,locale)}</option>)}</select>:
    <button className="extra-toggle" type="button" aria-label={t(quantity?"remove":"add",{service:name})} aria-pressed={quantity>0} disabled={disabled} onClick={()=>onChange(quantity?0:1)}>{quantity?<Check size={19}/>:<span aria-hidden="true">+</span>}</button>}
  </div>
  {max===0&&<small className="extra-disabled-note">{t("unavailable")}</small>}
 </article>;
}
export function PlanComparison({locale}:{locale:Locale}){
 const t=useTranslations("pricing");
 const rows=[
  {label:"annual",values:plans.map(x=>formatCurrency(x.annualCents,locale)+" "+t("perYear"))},
  {label:"self",values:plans.map(()=>formatCurrency(0,locale))},
  {label:"managed",values:plans.map(x=>formatCurrency(x.managedSetupCents,locale)+" · "+t("once"))},
  {label:"website",values:plans.map(()=>1)},
  {label:"pages",values:plans.map(x=>x.pages)},
  {label:"languages",values:plans.map(x=>x.siteLanguages)},
  {label:"storage",values:plans.map(x=>formatStorageMb(x.storageMb,locale))},
  {label:"team",values:plans.map(x=>x.teamMembers)},
  {label:"template",values:plans.map(()=>true)},
  {label:"domain",values:plans.map(()=>true)},
  {label:"maintenance",values:plans.map(()=>true)},
  {label:"seo",values:plans.map(x=>t(x.id==="essential"?"basic":"advanced"))},
  {label:"blog",values:plans.map(x=>x.id!=="essential")},
  {label:"booking",values:plans.map(x=>x.booking)},
  {label:"commerce",values:plans.map(x=>x.commerce)},
  {label:"products",values:plans.map(x=>x.commerce?x.productLimit:false)},
  {label:"support",values:plans.map(x=>t(x.id==="business"?"priority":"standard"))}
 ] as const;
 return <section className="shell pricing-section comparison-section" id="compare"><div className="pricing-section-heading"><div><h2>{t("compareTitle")}</h2><p>{t("compareDescription")}</p></div><a className="public-text-link" href="#configure">{t("configure")} <ArrowRight size={16}/></a></div>
  <p className="comparison-scroll-hint">{t("compareScroll")}</p>
  <div className="comparison-scroll" tabIndex={0} role="region" aria-label={t("compareTitle")}>
   <table className="comparison-table" data-testid="plan-comparison">
    <thead><tr><th scope="col">{t("features")}</th>{plans.map(plan=><th key={plan.id} scope="col"><strong>{planLabels[plan.id]}</strong><span>{formatCurrency(plan.monthlyCents,locale)} {t("perMonth")}</span></th>)}</tr></thead>
    <tbody>{rows.map(row=><tr key={row.label}><th scope="row">{t(row.label)}</th>{row.values.map((value,i)=><td key={plans[i].id}>{typeof value==="boolean"?<span className={value?"feature-yes":"feature-no"}>{value?<Check size={17} aria-hidden="true"/>:<Minus size={17} aria-hidden="true"/>}{t(value?"yes":"no")}</span>:typeof value==="number"?formatNumber(value,locale):value}</td>)}</tr>)}</tbody>
   </table>
  </div><p className="comparison-note">{t("languageNote")}</p>
 </section>;
}
