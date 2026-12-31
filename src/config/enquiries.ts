import {z} from "zod";
import {uid} from "./site-builder";
export const enquiryRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read"),workspace:uid}).strict(),
 z.object({action:z.literal("setting"),workspace:uid,site:uid,enabled:z.boolean()}).strict(),
 z.object({action:z.literal("resolve"),workspace:uid,id:uid,next:z.enum(["converted","archived"])}).strict(),
 z.object({action:z.literal("submit"),site:uid,request:uid,alias:z.string().trim().regex(/^[A-Za-z0-9 _-]{1,60}$/),email:z.string().trim().toLowerCase().max(120).regex(/^[A-Za-z0-9._+-]+@example[.]com$/),message:z.string().trim().min(1).max(600).regex(/^[^\x00-\x1f\x7f]*$/),test:z.literal(true)}).strict()
]);
export const enquiryData=z.object({settings:z.array(z.object({website_id:uid,enabled:z.boolean()})).max(500),records:z.array(z.object({id:uid,website_id:uid,alias:z.string(),email:z.string(),message:z.string(),state:z.enum(["new","converted","archived"]),contact_id:uid.nullable(),created_at:z.string(),updated_at:z.string()})).max(500)}).strict();
export type EnquiryData=z.infer<typeof enquiryData>;
