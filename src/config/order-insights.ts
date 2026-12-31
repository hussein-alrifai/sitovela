export const orderStates=["pending","confirmed","shipped","completed","rejected","cancelled","refunded"] as const;
export type OrderState=typeof orderStates[number];
type Row=Record<string,unknown>;
const string=(r:Row,k:string)=>typeof r[k]==="string"?String(r[k]):"";
const cents=(r:Row,k:string)=>typeof r[k]==="number"&&Number.isSafeInteger(r[k])&&Number(r[k])>=0?Number(r[k]):0;
export type OrderFilter={site:string;state:string;fulfillment:string;query:string};
export const defaultOrderFilter:OrderFilter={site:"all",state:"all",fulfillment:"all",query:""};
export function filterOrders(rows:Row[],filter:OrderFilter,siteNames:Record<string,string>){
 const query=filter.query.trim().toLowerCase();
 return rows.filter(r=>(filter.site==="all"||string(r,"website_id")===filter.site)&&(filter.state==="all"||string(r,"state")===filter.state)&&(filter.fulfillment==="all"||string(r,"fulfillment")===filter.fulfillment)&&(!query||[string(r,"id"),string(r,"alias"),siteNames[string(r,"website_id")]??""].some(s=>s.toLowerCase().includes(query))));
}
export function summarizeOrders(rows:Row[]){
 return {count:rows.length,pending:rows.filter(r=>r.state==="pending").length,fulfilling:rows.filter(r=>r.state==="confirmed"||r.state==="shipped").length,completed:rows.filter(r=>r.state==="completed").length,completedCents:rows.filter(r=>r.state==="completed").reduce((n,r)=>n+cents(r,"total_cents"),0)};
}
// Scope is determined by the authenticated read endpoint; export only non-contact order fields.
export function orderExport(rows:Row[]){
 return {kind:"sitovela_test_order_report",currency:"EUR",orders:rows.map(r=>({order_id:string(r,"id"),website_id:string(r,"website_id"),state:string(r,"state"),fulfillment:string(r,"fulfillment"),subtotal_cents:cents(r,"subtotal_cents"),discount_cents:cents(r,"discount_cents"),total_cents:cents(r,"total_cents"),refund_cents:cents(r,"refund_cents"),created_at:string(r,"created_at")}))};
}
