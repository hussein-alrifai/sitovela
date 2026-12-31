import type {AccessWorkspace,WorkspaceSnapshot} from "./workspaces";
import {previewDraftLimit} from "./workspaces";
import {workspaceRoute} from "./workspace-route";
import type {Locale} from "../i18n/routing";

export function workspaceSelection(snapshot:WorkspaceSnapshot,requested:string|string[]|undefined){
 if(snapshot.kind!=="ready")return undefined;
 return requested===undefined?snapshot.workspaces[0]:typeof requested==="string"?snapshot.workspaces.find(w=>w.id===requested):undefined;
}
export function workspaceHome(locale:Locale,workspace:string){
 return "/"+locale+"/workspace?"+new URLSearchParams({workspace});
}
export function workspaceActions(w:AccessWorkspace,locale:Locale,operations:boolean,growth:boolean){
 const t=(en:string,it:string)=>locale==="it"?it:en;
 const items:{key:string;label:string;description:string;href:string}[]=[];
 const isManager=w.role==="owner"||w.role==="business_admin";
 const add=(key:string,label:string,description:string,area:"operations"|"growth",module:string)=>items.push({key,label,description,href:workspaceRoute(locale,area,w.id,module)});
 if(operations&&isManager){
  add("managed",t("Managed website services","Servizi siti assistiti"),t("Request professional help","Richiedi assistenza professionale"),"operations","managed");
  add("domains",t("Domains","Domini"),t("Short links and domain requests","Link brevi e richieste dominio"),"operations","domains");
  add("crm",t("Contacts & enquiries","Contatti e richieste"),t("Review enquiries and track leads","Gestisci richieste e contatti"),"operations","crm");
  if(w.booking_access){add("bookings",t("Bookings","Prenotazioni"),t("Review requests and appointments","Gestisci richieste e appuntamenti"),"operations","bookings");add("staff",t("Staff & availability","Staff e disponibilità"),t("Manage service schedules","Gestisci orari dei servizi"),"operations","staff")}
  if(w.commerce_access)add("products",t("Products & stock","Prodotti e scorte"),t("Manage catalogue and inventory","Gestisci catalogo e magazzino"),"operations","products");
  if(w.role==="owner"){add("billing",t("Test billing","Abbonamenti di prova"),t("Compare plans and test subscription","Confronta piani e abbonamenti test"),"operations","billing");add("fiscal",t("Fiscal preparation","Preparazione fiscale"),t("Prepare billing details","Prepara i dati di fatturazione"),"operations","fiscal")}
 }
 if(growth&&operations&&isManager){
  if(w.commerce_access){add("orders",t("Orders","Ordini"),t("Review test orders and fulfillment","Gestisci ordini e consegne test"),"growth","orders");add("promotions",t("Promotions","Promozioni"),t("Manage test coupon codes","Gestisci coupon di prova"),"growth","promotions")}
  if(w.commerce_access&&w.role==="owner")add("merchant",t("Merchant onboarding","Onboarding venditore"),t("Stripe Connect sandbox","Sandbox Stripe Connect"),"growth","merchant");
  if(w.plan_id!=="essential")add("blog",t("Blog","Blog"),t("Manage articles","Gestisci articoli"),"growth","blog");
  add("menu",t("Restaurant menu","Menu ristorante"),t("Manage dishes and prices","Gestisci piatti e prezzi"),"growth","menu");
  add("analytics",t("Analytics","Analisi"),t("Review aggregate website views","Consulta le visualizzazioni aggregate"),"growth","analytics");
  add("seo",t("SEO","SEO"),t("Manage search metadata","Gestisci metadati di ricerca"),"growth","seo");
  add("notifications",t("Notifications","Notifiche"),t("Review workspace messages","Consulta messaggi dell’area"),"growth","notifications");
  add("support",t("Support","Assistenza"),t("Open or review support tickets","Apri o consulta ticket"),"growth","support");
  add("monitoring",t("Usage & domains","Utilizzo e domini"),t("Review workspace usage","Consulta utilizzo dell’area"),"growth","monitoring");
 }
 return items;
}
export function workspaceUsage(w:AccessWorkspace){
 return {projects:w.websites.length,projectLimit:previewDraftLimit,seats:w.team_used,pending:w.pending_count,seatsAvailable:Math.max(0,w.limits.team_members-w.team_used-w.pending_count)};
}
