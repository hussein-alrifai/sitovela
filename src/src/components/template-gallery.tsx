"use client";
import {useState} from "react";
import {useSearchParams} from "next/navigation";
import {useTranslations} from "next-intl";
import {ArrowUpRight, Search, X} from "lucide-react";
import {Link} from "@/i18n/navigation";
import {templateDetails,templateFilters,templateHref,templatePlan,isTemplateFilter,filterTemplates,type TemplateFilter,type TemplateId} from "@/config/templates";
import {solutions} from "@/config/public";
export function TemplateThumbnail({id}:{id:TemplateId}){
 const t=useTranslations("gallery"),item=templateDetails[id],photo=solutions[item.solution].photo;
 return <div className={`template-thumbnail thumbnail-${id} thumbnail-${item.layout}`} style={{"--sample-paper":item.paper,"--sample-accent":item.accent,"--sample-ink":item.ink} as React.CSSProperties} aria-hidden="true">
 <div className="thumbnail-browser"><i/><i/><i/><span>{id}.example</span></div>
 <div className="thumbnail-site"><div className="thumbnail-wordmark">{item.name}<span>.</span></div><div className="thumbnail-main"><div className="thumbnail-copy"><small>{t(`items.${id}.tagline`)}</small><strong>{t(`items.${id}.hero`)}</strong><span>{t(`items.${id}.cta`)}</span></div><div className={`industry-photo photo-${photo} thumbnail-photo`}><div/></div></div></div>
 </div>;
}
export function TemplateCard({id}:{id:TemplateId}){
 const t=useTranslations("gallery"),item=templateDetails[id],plan=templatePlan(id);
 return <article className="gallery-card" data-testid={`gallery-template-${id}`}>
  <Link href={templateHref(id)} className="gallery-card-visual" aria-label={t("view",{name:item.name})}><TemplateThumbnail id={id}/></Link>
  <div className="gallery-card-body"><div className="gallery-card-name"><h2><Link href={templateHref(id)}>{item.name}</Link></h2><span>{t(`items.${id}.industry`)}</span></div><p>{t(`items.${id}.description`)}</p><div className="gallery-card-footer"><span>{t("recommended",{plan:plan[0].toUpperCase()+plan.slice(1)})}</span><Link className="button button-secondary" href={templateHref(id)} aria-label={t("view",{name:item.name})}><span>{t("view",{name:item.name})}</span><ArrowUpRight size={16}/></Link></div></div>
 </article>;
}
export function TemplateGallery(){
 const params=useSearchParams(),filterValue=params.get("type");
 const type=isTemplateFilter(filterValue)?filterValue:"all";
 function select(filter:TemplateFilter){const url=new URL(window.location.href);url.searchParams.delete("type");if(filter!=="all")url.searchParams.set("type",filter);window.history.replaceState(null,"",url.pathname+url.search+url.hash);}
 return <GalleryView filter={type} onFilter={select}/>;
}
export function GalleryFallback(){return <GalleryView filter="all"/>}
function GalleryView({filter,onFilter}:{filter:TemplateFilter;onFilter?:(v:TemplateFilter)=>void}){
 const t=useTranslations("gallery"),[query,setQuery]=useState("");
 const normal=(v:string)=>v.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
 const list=filterTemplates(filter).filter(id=>normal(templateDetails[id].name+" "+t(`items.${id}.industry`)+" "+t(`items.${id}.description`)).includes(normal(query)));
 const clear=()=>{setQuery("");onFilter?.("all")};
 return <section className="shell gallery-content" id="gallery">
  <div className="gallery-filters"><fieldset disabled={!onFilter} className="gallery-filter-set"><legend className="sr-only">{t("filter")}</legend>{templateFilters.map(id=><label key={id} className={filter===id?"is-selected":""}><input type="radio" name="template-type" value={id} checked={filter===id} onChange={()=>onFilter?.(id)}/><span>{t(id)}</span></label>)}</fieldset>
   <label className="gallery-search"><Search size={18} aria-hidden="true"/><span className="sr-only">{t("search")}</span><input value={query} disabled={!onFilter} onChange={e=>setQuery(e.target.value.slice(0,100))} type="search" placeholder={t("searchPlaceholder")}/></label>
  </div>
  {!onFilter&&<p className="gallery-static-note">{t("galleryStatic")}</p>}
  <div className="gallery-result-row"><p role="status">{t("results",{count:list.length})}</p>{(query||filter!=="all")&&<button type="button" className="button button-ghost" onClick={clear}><X size={15}/>{t("clear")}</button>}</div>
  {list.length?<div className="template-gallery-grid">{list.map(id=><TemplateCard key={id} id={id}/>)}</div>:<div className="gallery-empty"><Search size={29}/><h2>{t("empty")}</h2><button className="button button-secondary" type="button" onClick={clear}>{t("clear")}</button></div>}
 </section>;
}
