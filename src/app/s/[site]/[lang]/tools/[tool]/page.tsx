import {notFound} from "next/navigation";
import {siteHref,type SiteLocale} from "@/config/site-builder";
import {readPublishedAddress} from "@/server/site-public";
import {readPublicTools} from "@/server/public-tools";
import {PublicBookingForm} from "@/components/public-booking-form";
import {StoreCheckout} from "@/components/store-checkout";
import {GrowthView} from "@/components/growth-view";
import {publicGrowthFlags,publicStore,publicMenu,publicBlog} from "@/server/growth-public";
import {publishedEnquiry} from "@/server/enquiry-settings";
import {PublicEnquiryForm} from "@/components/public-enquiry-form";
import {getAuthSettings} from "@/server/auth-settings";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{site:string;lang:string;tool:string}>}){
 const {site:address,lang,tool}=await params,r=await readPublishedAddress(address),it=lang==="it",auth=getAuthSettings();
 if(!r||auth.mode!=="live"||!r.doc.pages.some(p=>p.locale===lang))notFound();
 const {site,doc}=r;
 const [data,flags,enquiry]=await Promise.all([readPublicTools(site),publicGrowthFlags(site),tool==="enquiry"?publishedEnquiry(site):Promise.resolve(false)]);
 if(!(tool==="booking"&&data?.booking||tool==="catalog"&&data?.catalog||tool==="menu"&&flags?.menu||tool==="blog"&&flags?.blog||tool==="enquiry"&&enquiry))notFound();
 const home=siteHref(site,lang as SiteLocale,"home",address,doc.default_locale),money=(n:number)=>new Intl.NumberFormat(it?"it-IT":"en-IE",{style:"currency",currency:"EUR"}).format(n/100);
 const title=tool==="booking"?(it?"Richiesta prenotazione":"Booking request"):tool==="catalog"?(it?"Catalogo prodotti":"Product catalogue"):tool==="menu"?(it?"Menu del ristorante":"Restaurant menu"):tool==="enquiry"?(it?"Richiesta di informazioni":"Send an enquiry"):"Blog";
 const store=tool==="catalog"&&flags?.checkout?await publicStore(site,lang):null;
 const menu=tool==="menu"?await publicMenu(site,lang):null,blog=tool==="blog"?await publicBlog(site,lang):null;
 if(tool==="menu"&&!menu||tool==="blog"&&!blog)notFound();
 return <main className="shell legal-document growth-public"><a href={home}>← {doc.brand.name}</a><h1>{title}</h1>
 {flags?.analytics&&<GrowthView site={site} origin={auth.origin} page={lang+"/"+tool}/>}
 {(tool==="booking"||tool==="catalog")&&<p className="legal-notice">{it?"Anteprima di sviluppo: nessun acquisto o servizio reale.":"Development preview: no real purchase or service."}</p>}
 {tool==="enquiry"&&<><p>{it?"Solo test. Non inserire dati personali reali.":"Test only. Do not enter real personal data."} <a href={auth.privacyUrl}>{it?"Informativa":"Privacy notice"}</a></p><PublicEnquiryForm site={site} it={it}/></>}{tool==="booking"&&data&&<><p>{it?"Usare solo dati di prova. Leggi l'informativa.":"Use test data only. Read the privacy notice."} <a href={auth.privacyUrl}>{it?"Informativa privacy":"Privacy notice"}</a></p><PublicBookingForm site={site} slots={data.slots} it={it}/></>}
 {tool==="catalog"&&data&&(store?<><p>{it?"Usa solo alias fittizi, senza dati personali.":"Use fictional aliases only, without personal information."} <a href={auth.privacyUrl}>{it?"Informativa privacy":"Privacy notice"}</a></p><StoreCheckout site={site} products={store} it={it}/></>:<div className="ops-plan-grid">{data.products.map((p,i)=><article key={i}><strong>{p.name}</strong><p>{p.description}</p><h3>{money(p.price_cents)}</h3><small>{p.available?(it?"Disponibile":"Available"):(it?"Non disponibile":"Unavailable")}</small></article>)}</div>)}
 {menu&&<><p><a className="button button-secondary" href={"/api/menu-qr?site="+address+"&lang="+lang}>{it?"Scarica QR del menu":"Download menu QR"}</a></p>{[...new Set(menu.map(m=>m.category))].map(category=><section key={category}><h2>{category}</h2><div className="ops-plan-grid">{menu.filter(m=>m.category===category).map((m,i)=><article key={i}><h3>{m.name}</h3><p>{m.description}</p><strong>{money(m.price_cents)}</strong>{m.allergens&&<p>{it?"Allergeni: ":"Allergens: "}{m.allergens}</p>}</article>)}</div></section>)}{!menu.length&&<p>{it?"Nessuna voce pubblicata.":"No items published."}</p>}</>}
 {blog&&<div className="ops-plan-grid">{blog.map(p=><article key={p.slug}><h2>{p.title}</h2><p>{p.excerpt}</p><a href={"/s/"+address+"/"+lang+"/tools/blog/"+p.slug}>{it?"Leggi articolo":"Read article"} →</a></article>)}{!blog.length&&<p>{it?"Nessun articolo pubblicato.":"No posts published."}</p>}</div>}
 </main>
}
