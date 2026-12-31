import {getAuthSettings} from "@/server/auth-settings";
import {operationsEnabled,stripeSettings} from "@/server/operations-settings";
import {boundedBytes,privateHeaders} from "@/server/builder-intake";
import {validStripeSignature,stripeCall,stripeEvent,sessionEvent,subscription,stripeState,matchesTestPrice,matchesCheckoutSubscription,sameBillingMetadata} from "@/server/stripe-test";
import {storageServiceClient} from "@/server/builder-clients";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(request:Request){
 const auth=getAuthSettings(),settings=stripeSettings();if(auth.mode!=="live"||!settings||!operationsEnabled(auth))return new Response(null,{status:503,headers:privateHeaders});
 try{
  const body=await boundedBytes(request,1000000);if(!validStripeSignature(body,request.headers.get("stripe-signature")??"",settings.hook))return new Response(null,{status:400,headers:privateHeaders});
  const parsed=stripeEvent.safeParse(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(body)));if(!parsed.success)return new Response(null,{status:400,headers:privateHeaders});
  const e=parsed.data;
  if(!["checkout.session.completed","checkout.session.expired","customer.subscription.created","customer.subscription.updated","customer.subscription.deleted"].includes(e.type))return new Response(null,{status:204,headers:privateHeaders});
  // Reload the current subscription so a delayed event never substitutes an older provider state.
  let sub:ReturnType<typeof subscription.parse>|null=null,meta:ReturnType<typeof sessionEvent.parse>["metadata"],customer:string|null=null,subId:string|null=null,state:string;
  if(e.type.startsWith("checkout.")){
   const raw=sessionEvent.safeParse(e.data.object);if(!raw.success)return new Response(null,{status:204,headers:privateHeaders});
   const s=raw.data;meta=s.metadata;customer=s.customer;subId=s.subscription;
   if(e.type==="checkout.session.expired"){state="cancelled"}else{
    if(!subId)return new Response(null,{status:503,headers:privateHeaders});
    sub=subscription.parse(await stripeCall(settings.key,"subscriptions/"+subId));if(!matchesCheckoutSubscription(s,sub))return new Response(null,{status:503,headers:privateHeaders});state=stripeState(sub.status);meta=sub.metadata;customer=sub.customer;
   }
  }else{
   const raw=subscription.pick({id:true,metadata:true,livemode:true}).safeParse(e.data.object);if(!raw.success)return new Response(null,{status:204,headers:privateHeaders});
   sub=subscription.parse(await stripeCall(settings.key,"subscriptions/"+raw.data.id));if(sub.id!==raw.data.id||!sameBillingMetadata(raw.data.metadata,sub.metadata))return new Response(null,{status:503,headers:privateHeaders});meta=sub.metadata;customer=sub.customer;subId=sub.id;state=stripeState(sub.status);
  }
  if(sub&&!matchesTestPrice(sub))return new Response(null,{status:503,headers:privateHeaders});
  const r=await storageServiceClient(auth).rpc("sitovela_sandbox_observe",{w:meta.workspace,r:meta.request,e:e.id,et:e.type,ts:e.created,c:customer,s:subId,st:state,p_plan:meta.plan,p_period:meta.period,p_end:sub&&(sub.items.data[0]?.current_period_end??sub.current_period_end)?new Date((sub.items.data[0]?.current_period_end??sub.current_period_end)!*1000).toISOString():null,p_cancel:sub?.cancel_at_period_end??false,p_auto:process.env.BILLING_ENTITLEMENTS_MODE==="test"});
  return new Response(null,{status:r.error?503:204,headers:privateHeaders});
 }catch{return new Response(null,{status:503,headers:privateHeaders})}
}
