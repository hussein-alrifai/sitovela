"use client";
import {Download,FilterX} from "lucide-react";
import {defaultOrderFilter,orderStates,orderExport,summarizeOrders,type OrderFilter} from "@/config/order-insights";
import {formatCurrency} from "@/i18n/format";
import type {Locale} from "@/i18n/routing";
type Row=Record<string,unknown>;
export function OrderFilterPanel({locale,sites,filter,setFilter,filtered,all,label}:{locale:Locale;sites:{value:string;label:string}[];filter:OrderFilter;setFilter:(filter:OrderFilter)=>void;filtered:Row[];all:Row[];label:(state:string)=>string}){
 const t=(en:string,it:string)=>locale==="it"?it:en,stats=summarizeOrders(filtered);
 function update(key:keyof OrderFilter,value:string){setFilter({...filter,[key]:value})}
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(orderExport(filtered),null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="sitoconte-test-orders.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="sv-order-filter"><div className="growth-kpis"><div><small>{t("Awaiting review","In attesa")}</small><strong>{stats.pending}</strong></div><div><small>{t("In fulfillment","In lavorazione")}</small><strong>{stats.fulfilling}</strong></div><div><small>{t("Completed test orders","Ordini test completati")}</small><strong>{stats.completed}</strong></div><div><small>{t("Completed test value (not revenue)","Valore test completato (non ricavi)")}</small><strong>{formatCurrency(stats.completedCents,locale)}</strong></div></div><div className="sv-filter-row sv-order-fields">
 <label className="auth-field">{t("Search orders","Cerca ordini")}<input type="search" value={filter.query} maxLength={120} onChange={e=>update("query",e.target.value)} placeholder={t("Order ID, alias or website","ID ordine, alias o sito")}/></label>
 <label className="auth-field">{t("Order website","Sito ordine")}<select value={filter.site} onChange={e=>update("site",e.target.value)}><option value="all">{t("All websites","Tutti i siti")}</option>{sites.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
 <label className="auth-field">{t("Order status","Stato ordine")}<select value={filter.state} onChange={e=>update("state",e.target.value)}><option value="all">{t("All statuses","Tutti gli stati")}</option>{orderStates.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>
 <label className="auth-field">{t("Fulfillment","Consegna")}<select value={filter.fulfillment} onChange={e=>update("fulfillment",e.target.value)}><option value="all">{t("All types","Tutti i tipi")}</option><option value="pickup">{t("Pickup","Ritiro")}</option><option value="shipping">{t("Shipping","Spedizione")}</option></select></label></div>
 <div className="sv-filter-actions"><small role="status">{filtered.length} / {all.length} {t("orders shown","ordini mostrati")}</small><button className="button button-secondary" type="button" onClick={()=>setFilter(defaultOrderFilter)}><FilterX size={15}/>{t("Clear filters","Azzera filtri")}</button><button className="button button-secondary" type="button" disabled={!filtered.length} onClick={download}><Download size={15}/>{t("Export test orders","Esporta ordini test")}</button></div></div>;
}
