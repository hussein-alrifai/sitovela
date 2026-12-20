"use client";
import {useState} from "react";
import {useTranslations} from "next-intl";
import {Monitor,Tablet,Smartphone,RotateCcw,ArrowDown,ArrowRight,Plus,Minus,ShoppingBag,Check,Clock} from "lucide-react";
import {templateDetails,type TemplateId} from "@/config/templates";
import {solutions} from "@/config/public";
import {formatCurrency} from "@/i18n/format";
import type {Locale} from "@/i18n/routing";

const devices=["desktop","tablet","mobile"] as const;
type Device=typeof devices[number];
const slots=["09:30","11:00","16:30"] as const;
const indices=[0,1,2] as const;
type Index=typeof indices[number];
export function TemplateDemo({id,locale}:{id:TemplateId;locale:Locale}){
 const t=useTranslations("gallery"),detail=templateDetails[id],photo=solutions[detail.solution].photo;
 const [device,setDevice]=useState<Device>("desktop");
 const [selected,setSelected]=useState<Index>(0);
 const [slot,setSlot]=useState<typeof slots[number]>("09:30");
 const [bag,setBag]=useState<[number,number,number]>([0,0,0]);
 const p=(key:"tagline"|"hero"|"sub"|"cta"|"aboutTitle"|"aboutText"|"section"|"features")=>t(`items.${id}.${key}`);
 const option=(i:Index,key:"title"|"description")=>t(`items.${id}.options.${i}.${key}`);
 const values="priceCents" in detail?detail.priceCents:undefined;
 const total=values?bag.reduce((sum,n,i)=>sum+n*values[i],0):0;
 const count=bag.reduce((a,b)=>a+b,0);
 const booking=["appointment","consultation","class"].includes(detail.mode);
 const media=(classname="")=><div className={`industry-photo photo-${photo} template-demo-photo ${classname}`} aria-hidden="true"><div/></div>;
 function reset(){setDevice("desktop");setSelected(0);setSlot("09:30");setBag([0,0,0]);}
 function adjust(i:Index,delta:number){setBag(prev=>prev.map((n,j)=>j===i?Math.max(0,Math.min(10,n+delta)):n) as [number,number,number])}
 return <div className="template-demo-shell" data-testid="template-demo">
  <div className="template-demo-toolbar"><div><strong>{t("demo")}</strong><span>{detail.name} · {id}.example</span></div>
   <div className="template-toolbar-controls"><div role="group" aria-label={t("device")} className="template-device-control">{devices.map((d,i)=>{const Icon=[Monitor,Tablet,Smartphone][i];return <button key={d} type="button" aria-label={t(d)} title={t(d)} aria-pressed={device===d} onClick={()=>setDevice(d)}><Icon size={19}/></button>})}</div><button className="button button-ghost demo-reset" type="button" onClick={reset}><RotateCcw size={17}/><span>{t("reset")}</span></button></div>
  </div>
  <div className="template-demo-canvas"><div className={`template-device-frame template-device-${device}`} data-testid="template-device" data-device={device}>
   <div className="template-browser-bar"><span className="browser-dots" aria-hidden="true"><i/><i/><i/></span><span>{id}.example</span><span aria-hidden="true">···</span></div>
   <article className={`sample-site sample-${id} sample-layout-${detail.layout} sample-font-${detail.style}`} style={{"--sample-paper":detail.paper,"--sample-accent":detail.accent,"--sample-ink":detail.ink} as React.CSSProperties} aria-label={detail.name}>
    <header className="sample-nav"><strong className="sample-wordmark">{detail.name}<span>.</span></strong><nav aria-label={t("demoNavigation")}><a href="#demo-about">{t("about")}</a><a href="#demo-interaction">{t("explore")}</a>{detail.mode==="shop"&&<a href="#demo-bag" className="sample-bag-link"><ShoppingBag size={16} aria-hidden="true"/>{t("bagCount",{count})}</a>}</nav></header>
    <section className="sample-hero"><div className="sample-hero-copy"><span className="sample-tagline">{p("tagline")}</span><h2>{p("hero")}</h2><p>{p("sub")}</p><a className="sample-button" href="#demo-interaction">{p("cta")} <ArrowDown size={16} aria-hidden="true"/></a></div>{media("sample-hero-image")}</section>
    <section className="sample-about" id="demo-about"><div><p className="sample-tagline">{t("about")}</p><h2>{p("aboutTitle")}</h2></div><p>{p("aboutText")}</p></section>
    <section className="sample-interaction" id="demo-interaction">
      <div className="sample-section-heading"><div><p className="sample-tagline">{t("try")}</p><h2>{p("section")}</h2></div><span>{p("features")}</span></div>
      {detail.mode==="shop"?<>
       <div className="sample-product-grid">{indices.map(i=><article className="sample-product" key={i}><div className="sample-product-icon" aria-hidden="true"><ShoppingBag size={26}/></div><h3>{option(i,"title")}</h3><p>{option(i,"description")}</p><strong>{formatCurrency(values![i],locale)}</strong>
        <div className="sample-quantity"><button aria-label={t("remove",{item:option(i,"title")})} disabled={bag[i]===0} onClick={()=>adjust(i,-1)} type="button"><Minus size={16}/></button><span data-testid={`bag-quantity-${i}`}>{bag[i]}</span><button aria-label={t("add",{item:option(i,"title")})} disabled={bag[i]===10} onClick={()=>adjust(i,1)} type="button"><Plus size={16}/></button></div></article>)}</div>
       <div className="sample-bag" id="demo-bag" data-testid="demo-bag"><div><ShoppingBag size={21}/><div><h3>{t("bag")}</h3><p aria-live="polite">{t("bagCount",{count})} · {t("bagTotal")}: <strong>{formatCurrency(total,locale)}</strong></p></div></div><p>{t("noCheckout")}</p></div>
      </>:<>
       <div className="sample-option-group" role="group" aria-label={t("option")}>{indices.map(i=><button type="button" key={i} onClick={()=>setSelected(i)} aria-pressed={selected===i} className={selected===i?"selected":""}><span>{option(i,"title")}</span>{selected===i?<Check size={17}/>:<ArrowRight size={17}/>}</button>)}</div>
       <article className="sample-option-detail" data-testid="sample-selection"><div><h3>{option(selected,"title")}</h3><p>{option(selected,"description")}</p></div>{values&&<div className="sample-option-price"><small>{t("samplePrice")}</small><strong>{formatCurrency(values[selected],locale)}</strong></div>}</article>
       {booking&&<div className="sample-appointment"><div className="sample-time-label"><Clock size={17}/><strong>{t("slot")}</strong><span>{t("slotNote")}</span></div><fieldset><legend className="sr-only">{t("slot")}</legend>{slots.map(time=><label key={time} className={slot===time?"selected":""}><input type="radio" name="sample-time" value={time} checked={slot===time} onChange={()=>setSlot(time)}/>{time}</label>)}</fieldset><p className="sample-selection-status" role="status">{t("sampleSelection",{item:option(selected,"title"),time:slot})}</p></div>}
      </>}
    </section>
    <footer className="sample-footer"><strong>{detail.name}<span>.</span></strong><p>{t("preview")}</p></footer>
   </article>
  </div></div>
 </div>;
}
