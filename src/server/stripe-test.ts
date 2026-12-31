import "server-only";
import {createHmac,timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {plans} from "../config/catalog";
export function validStripeSignature(body:Uint8Array,header:string,secret:string,now=Math.floor(Date.now()/1000)){
 const items=header.split(",").map(v=>v.split("=")),ts=items.find(v=>v[0]==="t")?.[1];
 if(!ts||!/^\d+$/.test(ts)||Math.abs(now-Number(ts))>300)return false;
 const mac=createHmac("sha256",secret).update(ts+".").update(body).digest();
 return items.some(([k,v])=>k==="v1"&&/^[a-f0-9]{64}$/.test(v??"")&&timingSafeEqual(mac,Buffer.from(v,"hex")));
}
export async function stripeCall(key:string,path:string,params?:URLSearchParams,idempotency?:string){
 const r=await fetch("https://api.stripe.com/v1/"+path,{method:params?"POST":"GET",headers:{Authorization:"Bearer "+key,...(params?{"Content-Type":"application/x-www-form-urlencoded"}:{}),...(idempotency?{"Idempotency-Key":idempotency}:{})},body:params,cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("Stripe unavailable");return await r.json() as unknown;
}
export function checkoutParams(origin:string,w:string,request:string,plan:typeof plans[number]["id"],period:"monthly"|"annual",locale:"it"|"en",customer:string|null){
 const p=plans.find(x=>x.id===plan)!;
 const fields=new URLSearchParams({"mode":"subscription","success_url":origin+"/"+locale+"/workspace/operations?workspace="+w+"&module=billing","cancel_url":origin+"/"+locale+"/workspace/operations?workspace="+w+"&module=billing","client_reference_id":w,"line_items[0][price_data][currency]":"eur","line_items[0][price_data][product_data][name]":"SitoConTe "+p.id+" (test)","line_items[0][price_data][unit_amount]":String(period==="monthly"?p.monthlyCents:p.annualCents),"line_items[0][price_data][recurring][interval]":period==="monthly"?"month":"year","line_items[0][quantity]":"1"});
 for(const [k,v] of Object.entries({workspace:w,request,plan,period})){fields.set("metadata["+k+"]",v);fields.set("subscription_data[metadata]["+k+"]",v)}
 if(customer)fields.set("customer",customer);return fields;
}
export const checkoutResult=z.object({id:z.string().regex(/^cs_test_[a-zA-Z0-9_]+$/),url:z.url().nullable(),livemode:z.literal(false)}).passthrough();
export function allowedStripeUrl(value:string|null,portal=false){if(!value)return null;try{const u=new URL(value);return u.protocol==="https:"&&u.hostname===(portal?"billing.stripe.com":"checkout.stripe.com")&&!u.username&&!u.password?u.href:null}catch{return null}}
const metadata=z.object({workspace:z.uuid(),request:z.uuid(),plan:z.enum(["essential","professional","business"]),period:z.enum(["monthly","annual"])}).passthrough();
export const stripeEvent=z.object({id:z.string().regex(/^evt_[a-zA-Z0-9_]+$/),type:z.string(),created:z.number().int().positive(),livemode:z.literal(false),data:z.object({object:z.unknown()})}).passthrough();
export const sessionEvent=z.object({id:z.string().regex(/^cs_test_[a-zA-Z0-9_]+$/),metadata,customer:z.string().regex(/^cus_[a-zA-Z0-9_]+$/).nullable(),subscription:z.string().regex(/^sub_[A-Za-z0-9_]+$/).nullable(),livemode:z.literal(false)}).passthrough();
export const subscription=z.object({id:z.string().regex(/^sub_[A-Za-z0-9_]+$/),metadata,customer:z.string().regex(/^cus_[A-Za-z0-9_]+$/),current_period_end:z.number().int().positive().optional(),cancel_at_period_end:z.boolean().optional(),status:z.enum(["active","trialing","past_due","unpaid","canceled","incomplete","incomplete_expired","paused"]),livemode:z.literal(false),items:z.object({data:z.array(z.object({quantity:z.number().int(),current_period_end:z.number().int().positive().optional(),price:z.object({currency:z.string(),unit_amount:z.number().int(),recurring:z.object({interval:z.string(),interval_count:z.number().int()})})})),has_more:z.boolean()})}).passthrough();
export function matchesTestPrice(sub:z.infer<typeof subscription>){const p=plans.find(x=>x.id===sub.metadata.plan)!;const a=sub.items.data[0];return !sub.items.has_more&&sub.items.data.length===1&&a.quantity===1&&a.price.currency==="eur"&&a.price.unit_amount===(sub.metadata.period==="monthly"?p.monthlyCents:p.annualCents)&&a.price.recurring.interval===(sub.metadata.period==="monthly"?"month":"year")&&a.price.recurring.interval_count===1}
export const stripeState=(s:z.infer<typeof subscription>["status"])=>s==="canceled"||s==="incomplete_expired"?"cancelled":s;
export function sameBillingMetadata(left:z.infer<typeof metadata>,right:z.infer<typeof metadata>){return left.workspace===right.workspace&&left.request===right.request&&left.plan===right.plan&&left.period===right.period}
export function matchesCheckoutSubscription(session:z.infer<typeof sessionEvent>,sub:z.infer<typeof subscription>){return session.subscription===sub.id&&(!session.customer||session.customer===sub.customer)&&sameBillingMetadata(session.metadata,sub.metadata)&&matchesTestPrice(sub)}
