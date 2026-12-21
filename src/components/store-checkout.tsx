"use client";
import {useRef,useState} from "react";
import type {Quote,StoreProduct} from "@/config/growth";
export function StoreCheckout({site,products,it}:{site:string;products:StoreProduct[];it:boolean}){
 const t=(a:string,b:string)=>it?a:b,money=(n:number)=>new Intl.NumberFormat(it?"it-IT":"en-IE",{style:"currency",currency:"EUR"}).format(n/100);
 const [qty,setQty]=useState<Record<string,number>>({}),[code,setCode]=useState(""),[alias,setAlias]=useState("Demo"),[fulfillment,setFulfillment]=useState("pickup"),[accepted,setAccepted]=useState(false),[quote,setQuote]=useState<Quote|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const lock=useRef(false),retry=useRef<{key:string;id:string}|null>(null);
 const items=products.filter(p=>qty[p.id]>0).map(p=>({product:p.id,quantity:qty[p.id]}));
 const invalidate=()=>{setQuote(null);setAccepted(false);setMessage("")};
 async function send(action:"quote"|"submit"){
  if(lock.current||!items.length||action==="submit"&&(!quote||!accepted))return;
  lock.current=true;setBusy(true);setMessage("");
  const input={site,items,code};
  try{
   let body:unknown={action,...input};
   if(action==="submit"&&quote){const payload={...input,alias,fulfillment,expected_total:quote.total_cents,test:true},key=JSON.stringify(payload);if(retry.current?.key!==key)retry.current={key,id:crypto.randomUUID()};body={action,...payload,request:retry.current.id}}
   const res=await fetch("/api/public-growth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"}),r=await res.json();
   if(r.status==="quoted"){setQuote(r.quote);setAccepted(false)}
   else if(r.status==="submitted"){setMessage(t("Ordine di prova registrato: ","Test order recorded: ")+r.id);setQty({});setQuote(null);setAccepted(false);retry.current=null}
   else{setMessage(t("Richiesta non riuscita. Controlla quantità, disponibilità e codice; riprova.","Request not completed. Check quantities, availability and code; retry."));if(res.status===409)setQuote(null)}
  }catch{setMessage(t("Connessione non riuscita. Puoi riprovare.","Connection failed. You can retry."))}
  finally{lock.current=false;setBusy(false)}
 }
 return <div className="growth-store"><fieldset disabled={busy}><div className="ops-plan-grid">{products.map(p=><article key={p.id}><strong>{p.name}</strong><p>{p.description}</p><h3>{money(p.price_cents)}</h3><label className="auth-field">{t("Quantità","Quantity")}<input type="number" min={0} max={20} step={1} value={qty[p.id]||0} disabled={!p.available} onChange={e=>{setQty({...qty,[p.id]:Math.max(0,Math.min(20,Math.floor(Number(e.target.value)||0)))});invalidate()}}/></label>{!p.available&&<small>{t("Non disponibile","Unavailable")}</small>}</article>)}</div><section className="growth-card"><h2>{t("Carrello di prova","Test cart")}</h2><p>{items.reduce((sum,p)=>sum+p.quantity,0)} {t("articoli","items")}</p><form onSubmit={e=>{e.preventDefault();void send("quote")}}><label className="auth-field">{t("Codice promozionale (facoltativo)","Promotion code (optional)")}<input maxLength={24} value={code} onChange={e=>{setCode(e.target.value);invalidate()}}/></label><button className="button button-primary" disabled={!items.length||items.length>20}>{t("Calcola totale","Calculate total")}</button></form>
 {quote&&<form onSubmit={e=>{e.preventDefault();void send("submit")}}><ul className="growth-lines">{quote.lines.map(p=><li key={p.product}>{p.quantity} × {p.name} <strong>{money(p.quantity*p.unit_cents)}</strong></li>)}<li>{t("Subtotale","Subtotal")} <strong>{money(quote.subtotal_cents)}</strong></li><li>{t("Sconto","Discount")} <strong>{money(quote.discount_cents)}</strong></li><li>{t("Totale di prova","Test total")} <strong>{money(quote.total_cents)}</strong></li></ul><p>{t("Nessun pagamento, tassa o costo di consegna calcolato.","No payment, tax or delivery charge is calculated.")}</p><label className="auth-field">{t("Alias fittizio","Fictional alias")}<input required maxLength={60} pattern="[A-Za-z0-9 _\\-]+" value={alias} onChange={e=>setAlias(e.target.value)}/></label><label className="auth-field">{t("Consegna di prova","Test fulfillment")}<select value={fulfillment} onChange={e=>setFulfillment(e.target.value)}><option value="pickup">{t("Ritiro","Pickup")}</option><option value="shipping">{t("Spedizione","Shipping")}</option></select></label><label className="growth-check"><input type="checkbox" required checked={accepted} onChange={e=>setAccepted(e.target.checked)}/>{t("Confermo che è un ordine fittizio, senza acquisto reale.","I confirm this is a fictional order, not a real purchase.")}</label><button className="button button-primary" disabled={!accepted}>{t("Invia ordine di prova","Submit test order")}</button></form>}
 </section></fieldset><p role="status">{message}</p></div>
}
