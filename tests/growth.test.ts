import {describe,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {cartItems,parseGrowthWrite,publicGrowthRequest,quoteSchema} from "../src/config/growth";
import {allowedConnectUrl,connectAccountParams} from "../src/server/stripe-connect-test";
import {connectSettings} from "../src/server/growth-settings";
const id="71000000-0000-4000-8000-000000000001",item={product:id,quantity:1};
describe("V0.44 test commerce boundaries",()=>{
 it("validates quantities and duplicate lines",()=>{expect(cartItems.safeParse([item]).success).toBe(true);expect(cartItems.safeParse([item,item]).success).toBe(false);expect(cartItems.safeParse([{...item,quantity:21}]).success).toBe(false)});
 it("rejects client price overrides",()=>{expect(publicGrowthRequest.safeParse({action:"quote",site:id,items:[{...item,unit_cents:1}],code:""}).success).toBe(false)});
 it("requires explicit test consent and fictional alias",()=>{const r={action:"submit",site:id,items:[item],code:"",request:id,alias:"Demo",fulfillment:"pickup",expected_total:1000,test:true};expect(publicGrowthRequest.safeParse(r).success).toBe(true);expect(publicGrowthRequest.safeParse({...r,test:false}).success).toBe(false);expect(publicGrowthRequest.safeParse({...r,alias:"real@example.com"}).success).toBe(false)});
 it("accepts only scoped promotion fields",()=>{const v={site:id,code:"demo",percent:10,max_uses:10,ends_at:"2027-01-01T10:00:00Z"};expect(parseGrowthWrite("promotions","create",v)).toEqual({...v,code:"DEMO"});expect(parseGrowthWrite("promotions","create",{...v,percent:100})).toBeNull();expect(parseGrowthWrite("orders","unknown",{})).toBeNull()});
 it("rejects incomplete quote response",()=>{expect(quoteSchema.safeParse({lines:[],total_cents:0}).success).toBe(false)});
 it("limits the Stripe hosted redirect to approved HTTPS host and path",()=>{expect(allowedConnectUrl("https://connect.stripe.com/setup/s/test")).toBeTruthy();for(const url of ["https://connect.stripe.com.evil.example/setup/a","http://connect.stripe.com/setup/a","https://connect.stripe.com/other","https://user@connect.stripe.com/setup/a"])expect(allowedConnectUrl(url)).toBeNull()});
 it("requires separate test-mode configuration and uses scoped account metadata",()=>{expect(connectSettings({CONNECT_MODE:"test",STRIPE_CONNECT_TEST_KEY:"sk_live_secret",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_test"})).toBeNull();const p=connectAccountParams(id,id);expect(p.get("country")).toBe("IT");expect(p.get("metadata[workspace]")).toBe(id)});
});
