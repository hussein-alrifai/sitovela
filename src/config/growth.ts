import {z} from "zod";
import {uid} from "./site-builder";
import {analyticsRevision} from "./release";
export const growthModules=["orders","merchant","menu","blog","analytics","seo","promotions","notifications","support","monitoring"] as const;
export type GrowthModule=typeof growthModules[number];
const text=(max:number,min=0)=>z.string().trim().min(min).max(max).regex(/^[^\x00-\x09\x0b\x0c\x0e-\x1f\x7f]*$/);
const site={site:uid},id=z.object({id:uid}).strict(),lang=z.enum(["it","en"]),slug=z.string().max(60).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const setting=z.object({...site,enabled:z.boolean()}).strict();
const menu={...site,locale:lang,category:text(80,1),name:text(120,1),description:text(500),allergens:text(200),price_cents:z.number().int().min(0).max(100000000),position:z.number().int().min(0).max(1000),active:z.boolean()};
const blog={...site,locale:lang,slug,title:text(120,1),excerpt:text(240),body:text(10000,1)};
export const orderStates=["pending","confirmed","rejected","cancelled","shipped","completed","refunded"] as const;
export const growthSchema={
 orders:{site_setting:setting,transition:z.object({id:uid,expected:z.enum(orderStates),next:z.enum(orderStates),tracking:text(120),restock:z.boolean()}).strict()},
 merchant:{},menu:{site_setting:setting,create:z.object(menu).strict(),edit:z.object({...menu,id:uid}).strict(),hide:id},
 blog:{site_setting:setting,create:z.object(blog).strict(),edit:z.object({...blog,id:uid}).strict(),state:z.object({id:uid,expected:z.enum(["draft","published","archived"]),next:z.enum(["draft","published","archived"])}).strict()},
 analytics:{site_setting:setting},seo:{save:z.object({...site,locale:lang,slug,title:text(70,1),description:text(160)}).strict()},
 promotions:{create:z.object({...site,code:z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{2,24}$/),percent:z.number().int().min(1).max(90),max_uses:z.number().int().min(1).max(500),ends_at:z.iso.datetime()}).strict(),disable:id},
 notifications:{read:id},support:{open:z.object({subject:text(120,3),category:z.enum(["technical","account","billing","general"]),body:text(2000,1)}).strict(),reply:z.object({id:uid,body:text(2000,1)}).strict(),close:id},monitoring:{}
} satisfies Record<GrowthModule,Record<string,z.ZodType>>;
export const growthRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read"),workspace:uid,module:z.enum(growthModules)}).strict(),
 z.object({action:z.literal("write"),workspace:uid,module:z.enum(growthModules),operation:z.string().max(24),value:z.unknown()}).strict(),
 z.object({action:z.literal("connect"),workspace:uid,locale:lang,accountAction:z.enum(["onboard","refresh"])}).strict()
]);
export function parseGrowthWrite(m:GrowthModule,op:string,v:unknown){const options:Record<string,z.ZodType>=growthSchema[m];if(!Object.hasOwn(options,op))return null;const p=options[op].safeParse(v);return p.success?p.data:null}
export const cartItems=z.array(z.object({product:uid,quantity:z.number().int().min(1).max(20)}).strict()).min(1).max(20).refine(a=>new Set(a.map(x=>x.product)).size===a.length);
const cart={site:uid,items:cartItems,code:z.string().trim().toUpperCase().regex(/^(?:[A-Z0-9_-]{2,24})?$/)};
export const publicGrowthRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("view"),site:uid,consent_revision:z.literal(analyticsRevision)}).strict(),
 z.object({action:z.literal("quote"),...cart}).strict(),
 z.object({action:z.literal("submit"),...cart,request:uid,alias:z.string().trim().regex(/^[A-Za-z0-9 _-]{1,60}$/),fulfillment:z.enum(["pickup","shipping"]),expected_total:z.number().int().min(0).max(1000000000),test:z.literal(true)}).strict()
]);
export const quoteSchema=z.object({lines:z.array(z.object({product:uid,name:z.string(),quantity:z.number().int(),unit_cents:z.number().int().min(0)})).min(1).max(20),subtotal_cents:z.number().int().nonnegative(),discount_cents:z.number().int().nonnegative(),total_cents:z.number().int().nonnegative(),promotion_code:z.string().nullable()}).strict();
export type Quote=z.infer<typeof quoteSchema>;
export const storeProducts=z.array(z.object({id:uid,name:z.string(),description:z.string(),price_cents:z.number().int().nonnegative(),available:z.boolean()})).max(100);
export type StoreProduct=z.infer<typeof storeProducts>[number];
export const supportAdminRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read")}).strict(),z.object({action:z.literal("change"),id:uid,expected:z.enum(["open","waiting_customer","resolved"]),next:z.enum(["waiting_customer","resolved","open"]),body:text(2000,1)}).strict()
]);
