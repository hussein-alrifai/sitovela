import {describe,it,expect,vi} from "vitest";
import {createHmac} from "node:crypto";
import {parseOperation,hostnameSchema,opsRequest} from "../src/config/operations";
import {operationsEnabled,stripeSettings} from "../src/server/operations-settings";
import type {AuthSettings} from "../src/server/auth-settings";
vi.mock("server-only",()=>({}));
import {validStripeSignature,checkoutParams,allowedStripeUrl,subscription,matchesTestPrice} from "../src/server/stripe-test";
const workspace="4dd0f416-6656-4729-a1a8-c22c7555d41a",request="6dd0f416-6656-4729-a1a8-c22c7555d41a";
describe("operations validation and billing preview",()=>{
 it("validates fixed operations, rejects tenant/role injection and numeric errors",()=>{
  expect(parseOperation("products","stock",{id:workspace,delta:-1,reason:"Test"})).not.toBeNull();
  expect(parseOperation("products","stock",{id:workspace,delta:0,reason:"Test"})).toBeNull();
  expect(parseOperation("products","stock",{id:workspace,delta:1.5,reason:"Test"})).toBeNull();
  expect(parseOperation("staff","create",{name:"Demo",role:"owner"})).toBeNull();
  expect(parseOperation("bookings","delete_anything",{})).toBeNull();
  expect(opsRequest.safeParse({action:"starter",workspace,request,name:"Forge",locale:"it",template:"forge"}).success).toBe(true);
 });
 it("restricts domains to hostnames rather than URLs or deployment aliases",()=>{
  expect(hostnameSchema.parse("WWW.Example.com")).toBe("www.example.com");
  for(const x of ["https://example.com","example.com/path","sitovela.vercel.app","localhost","site..com","-site.com"])expect(hostnameSchema.safeParse(x).success).toBe(false);
 });
 it("features remain off unless explicitly enabled, Stripe live keys never work",()=>{
  const auth={mode:"live"} as AuthSettings;
  expect(operationsEnabled(auth,{})).toBe(false);
  expect(operationsEnabled(auth,{WORKSPACE_MODE:"live",BUILDER_MODE:"live",OPERATIONS_MODE:"live"})).toBe(true);
  expect(stripeSettings({BILLING_MODE:"test",STRIPE_SECRET_KEY:"sk_live_secret",STRIPE_WEBHOOK_SECRET:"whsec_demo",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_demo"})).toBeNull();
  expect(stripeSettings({BILLING_MODE:"test",STRIPE_SECRET_KEY:"sk_test_demo",STRIPE_WEBHOOK_SECRET:"whsec_demo",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_demo"})).not.toBeNull();
 });
 it("uses the original subscription price and routes only to Stripe HTTPS destinations",()=>{
  const p=checkoutParams("https://sitovela.vercel.app",workspace,request,"professional","annual","it",null);
  expect(p.get("line_items[0][price_data][unit_amount]")).toBe("39000");
  expect(p.get("line_items[0][price_data][recurring][interval]")).toBe("year");
  expect(p.get("subscription_data[metadata][workspace]")).toBe(workspace);
  expect(allowedStripeUrl("https://checkout.stripe.com/c/pay/cs_test_test")).not.toBeNull();
  expect(allowedStripeUrl("https://checkout.stripe.com.evil.example")).toBeNull();
  expect(allowedStripeUrl("https://billing.stripe.com/p/session/demo",true)).not.toBeNull();
 });
 it("rejects tampered, stale and invalid webhook signatures",()=>{
  const body=Buffer.from('{"id":"evt_demo"}'),ts=1200,secret="whsec_demo",mac=createHmac("sha256",secret).update(ts+".").update(body).digest("hex");
  expect(validStripeSignature(body,"t="+ts+",v1="+mac,secret,ts)).toBe(true);
  expect(validStripeSignature(Buffer.from("different"),"t="+ts+",v1="+mac,secret,ts)).toBe(false);
  expect(validStripeSignature(body,"t="+ts+",v1="+mac,secret,ts+301)).toBe(false);
 });
 it("validates test subscription prices rather than trusting metadata alone",()=>{
  const data={id:"sub_demo",metadata:{workspace,request,plan:"professional",period:"annual"},customer:"cus_demo",status:"active",livemode:false,items:{has_more:false,data:[{quantity:1,price:{currency:"eur",unit_amount:39000,recurring:{interval:"year",interval_count:1}}}]}};
  expect(matchesTestPrice(subscription.parse(data))).toBe(true);
  data.items.data[0].price.unit_amount=1;expect(matchesTestPrice(subscription.parse(data))).toBe(false);
  expect(subscription.safeParse({...data,livemode:true}).success).toBe(false);
 });
});
