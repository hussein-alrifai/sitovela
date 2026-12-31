import type {CSSProperties,MouseEvent} from "react";
import {imageHref,siteHref,type SiteDocument,type SitePage,type SiteBlock,type SiteItem,type SiteLocale} from "../config/site-builder";
const languageNames:Record<SiteLocale,string>={it:"Italiano",en:"English",fr:"Français",de:"Deutsch",es:"Español"};
const sampleLabel:Record<SiteLocale,string>={it:"Immagine dimostrativa · non pubblicata",en:"Sample image · not published",fr:"Image d’exemple · non publiée",de:"Beispielfoto · nicht veröffentlicht",es:"Imagen de ejemplo · no publicada"};
const allergensLabel:Record<SiteLocale,string>={it:"Allergeni",en:"Allergens",fr:"Allergènes",de:"Allergene",es:"Alérgenos"};
const templatePhoto={studio:"studio",tavola:"restaurant",frame:"photographer",forma:"professional",atelier:"retail",terra:"hospitality",forge:"trades",pulse:"fitness"};
const navLabel:Record<SiteLocale,string>={it:"Navigazione del sito",en:"Website navigation",fr:"Navigation du site",de:"Website-Navigation",es:"Navegación del sitio"};
const languageLabel:Record<SiteLocale,string>={it:"Lingue del sito",en:"Website languages",fr:"Langues du site",de:"Website-Sprachen",es:"Idiomas del sitio"};
function onAccent(hex:string){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);const l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];return (l+.05)/.05>=4.5?"#000000":"#ffffff"}
type Props={site:string;address?:string;document:SiteDocument;page:SitePage;published:boolean;tools?:{booking:boolean;catalog:boolean;menu?:boolean;blog?:boolean;enquiry?:boolean;origin:string};onNavigate?:(locale:SiteLocale,slug:string)=>void};
function SiteImage({site,id,alt,published,className}:{site:string;id:string;alt:string;published:boolean;className?:string}){
 // Only the scoped immutable WebP media endpoint is used; arbitrary URLs are never accepted as image sources.
 // eslint-disable-next-line @next/next/no-img-element
 return <img className={className} src={imageHref(site,id,published)} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer"/>;
}
export function WebsiteRenderer({site,address=site,document:doc,page,published,onNavigate,tools}:Props){
 const {brand}=doc,locale=page.locale;
 const pages=doc.pages.filter(p=>p.locale===locale),langs=[...new Set(doc.pages.map(p=>p.locale))];
 const styles={"--site-accent":brand.accent,"--site-on-accent":onAccent(brand.accent)} as CSSProperties;
 function navigate(e:MouseEvent<HTMLAnchorElement>,lang:SiteLocale,slug:string){if(!published){e.preventDefault();onNavigate?.(lang,slug)}}
 function pageLink(lang:SiteLocale,slug:string,label:string,className?:string,current?:boolean){return <a className={className} key={lang+":"+slug} href={siteHref(site,lang,slug,address,doc.default_locale)} onClick={published?undefined:e=>navigate(e,lang,slug)} aria-current={current?"page":undefined}>{label}</a>}
 function action(b:SiteBlock){
  if(!b.action_label||!b.action_href)return null;
  if(b.action_href.startsWith("page:"))return pageLink(locale,b.action_href.slice(5),b.action_label,"site-action");
  return <a className="site-action" href={b.action_href} target="_blank" rel="noopener noreferrer" onClick={published?undefined:e=>e.preventDefault()}>{b.action_label}</a>;
 }
 function itemVisual(i:SiteItem,index:number,menu:boolean){return <article className="site-item" key={index}>{i.media&&<SiteImage site={site} id={i.media} alt={i.alt} published={published}/>}<div><h3>{i.title}</h3>{i.detail&&<span className="site-item-detail">{i.detail}</span>}{i.body&&<p>{i.body}</p>}{menu&&i.note&&<p className="site-allergens">{allergensLabel[locale]}: {i.note}</p>}</div></article>}
 function content(b:SiteBlock,index:number){
  const hasContent=b.body||b.media||b.items.length||b.action_label;
  // Empty starter sections are editor guidance, not misleading claims on a published page.
  if(published&&!hasContent&&b.kind!=="hero"&&b.kind!=="contact"&&b.kind!=="text"&&index!==0)return null;
  const illustrative=!published&&b.kind==="hero"&&!b.media;
  const heading=index===0?"h1":"h2";
  const Title=heading;
  return <section className={"site-block site-block-"+b.kind+" site-layout-"+b.layout+(b.media||illustrative?" has-image":"")} key={b.id} id={"block-"+b.id}>
   <div className="site-block-inner"><div className="site-block-copy"><Title>{b.title}</Title>{b.body&&<p>{b.body}</p>}{action(b)}</div>{b.media?<div className="site-block-image"><SiteImage site={site} id={b.media} alt={b.alt} published={published}/></div>:illustrative?<figure className="site-block-image site-sample"><div className={"industry-photo photo-"+templatePhoto[doc.template]} aria-hidden="true"><div/></div><figcaption>{sampleLabel[locale]}</figcaption></figure>:null}{b.items.length>0&&<div className="site-items">{b.kind==="faq"?b.items.map((i,n)=><details key={n} className="site-faq"><summary>{i.title}</summary>{i.body&&<p>{i.body}</p>}{i.detail&&<p>{i.detail}</p>}</details>):b.items.map((i,n)=>itemVisual(i,n,b.kind==="menu"))}</div>}</div>
  </section>;
 }
 const Content=published?"main":"div";
 return <div className="rendered-site" data-published={published?"true":"false"} data-template={doc.template} data-palette={brand.palette} data-font={brand.font} data-radius={brand.radius} style={styles} lang={locale}>
  <header className="rendered-site-header"><a className="site-brand" href={siteHref(site,locale,"home",address,doc.default_locale)} onClick={published?undefined:e=>navigate(e,locale,"home")}>{brand.logo?<SiteImage site={site} id={brand.logo} alt={brand.name} published={published}/>:<span>{brand.name}</span>}</a>
   <nav aria-label={navLabel[locale]}>{pages.filter(p=>p.nav).map(p=>pageLink(locale,p.slug,p.title,undefined,p.slug===page.slug))}{published&&tools?.booking&&<a href={tools.origin+"/s/"+address+"/"+locale+"/tools/booking"}>{locale==="it"?"Prenotazioni":"Booking"}</a>}{published&&tools?.catalog&&<a href={tools.origin+"/s/"+address+"/"+locale+"/tools/catalog"}>{locale==="it"?"Catalogo":"Catalogue"}</a>}{published&&tools?.menu&&<a href={tools.origin+"/s/"+address+"/"+locale+"/tools/menu"}>Menu</a>}{published&&tools?.enquiry&&<a href={tools.origin+"/s/"+address+"/"+locale+"/tools/enquiry"}>{locale==="it"?"Richieste":"Enquiries"}</a>}{published&&tools?.blog&&<a href={tools.origin+"/s/"+address+"/"+locale+"/tools/blog"}>Blog</a>}</nav>
   {langs.length>1&&<nav className="site-languages" aria-label={languageLabel[locale]}>{langs.map(l=>pageLink(l,doc.pages.some(p=>p.locale===l&&p.slug===page.slug)?page.slug:"home",languageNames[l],undefined,l===locale))}</nav>}
  </header>
  {brand.tagline&&<div className="site-tagline">{brand.tagline}</div>}
  <Content className="rendered-site-content" id="site-content">{page.blocks.map(content)}</Content>
  <footer className="rendered-site-footer"><strong>{brand.name}</strong><nav aria-label={navLabel[locale]}>{pages.filter(p=>p.nav).map(p=>pageLink(locale,p.slug,p.title))}</nav></footer>
 </div>;
}
