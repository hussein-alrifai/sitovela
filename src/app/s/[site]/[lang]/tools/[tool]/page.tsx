import {notFound} from "next/navigation";
import {readPublishedSite} from "@/server/site-public";
import {readPublicTools} from "@/server/public-tools";
import {PublicBookingForm} from "@/components/public-booking-form";
import {getAuthSettings} from "@/server/auth-settings";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{site:string;lang:string;tool:string}>}){
 const {site,lang,tool}=await params,doc=await readPublishedSite(site),data=await readPublicTools(site),it=lang==="it",auth=getAuthSettings();
 if(!doc||!data||auth.mode!=="live"||!doc.pages.some(p=>p.locale===lang)||!(tool==="booking"&&data.booking||tool==="catalog"&&data.catalog))notFound();
 return <main className="shell legal-document"><a href={"/s/"+site+"/"+lang+"/home"}>← {doc.brand.name}</a><h1>{tool==="booking"?(it?"Richiesta prenotazione":"Booking request"):(it?"Catalogo prodotti":"Product catalogue")}</h1>
 <p className="legal-notice">{it?"Anteprima di sviluppo: nessun acquisto o servizio reale.":"Development preview: no real purchase or service."}</p>{tool==="booking"?<><p>{it?"Usare solo dati di prova. Leggi l'informativa.":"Use test data only. Read the privacy notice."} <a href={auth.privacyUrl}>{it?"Informativa privacy":"Privacy notice"}</a></p><PublicBookingForm site={site} slots={data.slots} it={it}/></>:<div className="ops-plan-grid">{data.products.map((p,i)=><article key={i}><strong>{p.name}</strong><p>{p.description}</p><h3>{new Intl.NumberFormat(it?"it-IT":"en-IE",{style:"currency",currency:"EUR"}).format(p.price_cents/100)}</h3><small>{p.available?(it?"Disponibile":"Available"):(it?"Non disponibile":"Unavailable")}</small></article>)}</div>}</main>
}
