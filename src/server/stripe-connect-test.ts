import "server-only";
import {z} from "zod";
import {stripeCall} from "./stripe-test";
const acct=z.string().regex(/^acct_[A-Za-z0-9_]+$/);
const data=z.object({id:acct,object:z.literal("account"),details_submitted:z.boolean(),charges_enabled:z.boolean(),payouts_enabled:z.boolean(),country:z.literal("IT"),metadata:z.object({workspace:z.uuid(),request:z.uuid()}).passthrough()}).passthrough();
export function allowedConnectUrl(value:string){try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="connect.stripe.com"&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith("/setup/")?u.href:null}catch{return null}}
export const connectAccountParams=(w:string,r:string)=>new URLSearchParams({country:"IT","controller[fees][payer]":"application","controller[losses][payments]":"application","controller[stripe_dashboard][type]":"express","capabilities[card_payments][requested]":"true","capabilities[transfers][requested]":"true","metadata[workspace]":w,"metadata[request]":r});
export async function connectAccount(key:string,w:string,r:string,account:string|null){
 if(!key.startsWith("sk_test_"))throw Error("test key required");
 const raw=account?await stripeCall(key,"accounts/"+acct.parse(account)):await stripeCall(key,"accounts",connectAccountParams(w,r),"sitovela-connect-"+r);
 const a=data.parse(raw);if(a.metadata.workspace!==w||a.metadata.request!==r||account&&a.id!==account)throw Error("account mismatch");return a;
}
export async function connectLink(key:string,account:string,back:string){
 if(!key.startsWith("sk_test_"))throw Error("test key required");
 const p=new URLSearchParams({account:acct.parse(account),type:"account_onboarding",return_url:back,refresh_url:back});
 const a=z.object({url:z.url()}).parse(await stripeCall(key,"account_links",p));const url=allowedConnectUrl(a.url);if(!url)throw Error("link unavailable");return url;
}
