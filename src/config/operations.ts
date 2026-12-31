import {z} from "zod";
import {isPlatformHost} from "./platform-domain";
import {builderTemplates,starterStyles,uid,siteDocumentSchema} from "./site-builder";
import {planIds} from "./workspaces";
export const modules=["managed","domains","bookings","staff","crm","products","billing","fiscal"] as const;
export type Module=typeof modules[number];
const txt=(n:number,min=0)=>z.string().trim().min(min).max(n).regex(/^[^\x00-\x1f\x7f]*$/);
const id=z.object({id:uid}).strict(),contact={name:txt(120,1),email:z.union([z.literal(""),z.email().max(254)]),phone:txt(40),notes:txt(600),state:z.enum(["lead","customer","archived"])};
const product={sku:z.string().regex(/^[A-Za-z0-9_-]{1,40}$/),name:txt(120,1),description:txt(1000),price_cents:z.number().int().min(0).max(100000000),active:z.boolean()};
export const hostnameSchema=z.string().trim().toLowerCase().max(253).regex(/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/).refine(h=>!h.endsWith(".vercel.app")&&!isPlatformHost(h));
const schema={
 managed:{create:z.object({site:uid,brief:txt(2000,1)}).strict(),cancel:id},
 domains:{create:z.object({site:uid,hostname:hostnameSchema}).strict(),disable:id},
 crm:{create:z.object(contact).strict(),edit:z.object({...contact,id:uid}).strict()},
 staff:{create:z.object({name:txt(100,1)}).strict(),disable:id},
 bookings:{slot:z.object({staff:uid,start:z.iso.datetime(),end:z.iso.datetime(),service:txt(120,1)}).strict(),book:z.object({slot:uid,contact:uid}).strict(),status:z.object({id:uid,state:z.enum(["cancelled","completed"])}).strict(),disable_slot:id,public_tool:z.object({site:uid,enabled:z.boolean()}).strict(),request_decision:z.object({id:uid,state:z.enum(["accepted","declined"])}).strict()},
 products:{create:z.object(product).strict(),edit:z.object({...product,id:uid}).strict(),stock:z.object({id:uid,delta:z.number().int().min(-1000000).max(1000000).refine(n=>n!==0),reason:txt(160,1)}).strict(),public_tool:z.object({site:uid,enabled:z.boolean()}).strict()},
 billing:{},
 fiscal:{profile:z.object({legal_name:txt(150,1),vat:txt(30),tax_code:txt(30),address:txt(220,1),postal_code:txt(12),city:txt(100),country:z.string().regex(/^[A-Z]{2}$/),recipient_code:txt(7),pec:z.union([z.literal(""),z.email().max(254)])}).strict(),draft:z.object({reference:txt(120,1),amount_cents:z.number().int().min(0).max(100000000),description:txt(200,1)}).strict(),review:id,export:id}
} satisfies Record<Module,Record<string,z.ZodType>>;
export const opsRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read"),workspace:uid,module:z.enum(modules)}).strict(),
 z.object({action:z.literal("write"),workspace:uid,module:z.enum(modules),operation:z.string().max(30),value:z.unknown()}).strict(),
 z.object({action:z.literal("starter"),workspace:uid,request:uid,name:txt(120,1),locale:z.enum(["it","en"]),template:z.enum(builderTemplates),style:z.enum(starterStyles).optional()}).strict(),
 z.object({action:z.literal("checkout"),workspace:uid,plan:z.enum(planIds),period:z.enum(["monthly","annual"]),locale:z.enum(["it","en"])}).strict(),
 z.object({action:z.literal("aliases"),workspace:uid}).strict(),
 z.object({action:z.literal("alias"),workspace:uid,site:uid,alias:z.string().min(3).max(48).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).refine(a=>!uid.safeParse(a).success,"Alias must not be a website ID")}).strict(),
 z.object({action:z.literal("portal"),workspace:uid,locale:z.enum(["it","en"])}).strict()
]);
export function parseOperation(module:Module,operation:string,value:unknown){const options:Record<string,z.ZodType>=schema[module];if(!Object.hasOwn(options,operation))return null;const p=options[operation].safeParse(value);return p.success?p.data:null}
export const operationsResponse=z.object({module:z.enum(modules),plan:z.enum(planIds),data:z.unknown()}).strict();
export const starterCheck=siteDocumentSchema;
