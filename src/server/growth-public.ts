import "server-only";
import {z} from "zod";
import {getAuthSettings} from "./auth-settings";
import {publicSiteClient} from "./builder-clients";
import {analyticsEnabled,checkoutEnabled,publicGrowthEnabled} from "./growth-settings";
import {uid} from "@/config/site-builder";
import {storeProducts} from "@/config/growth";
const flags=z.object({checkout:z.boolean(),menu:z.boolean(),blog:z.boolean(),analytics:z.boolean()}).strict();
const menu=z.array(z.object({category:z.string(),name:z.string(),description:z.string(),allergens:z.string(),price_cents:z.number().int().nonnegative(),position:z.number().int()})).max(300);
const blogIndex=z.array(z.object({slug:z.string(),title:z.string(),excerpt:z.string(),published_at:z.string()})).max(80);
const blogPost=z.object({slug:z.string(),title:z.string(),excerpt:z.string(),body:z.string(),published_at:z.string()}).strict();
const seo=z.object({title:z.string().max(70),description:z.string().max(160)}).strict();
async function load<T>(site:string,kind:string,lang:string,slug:string,schema:z.ZodType<T>):Promise<T|null>{
 const auth=getAuthSettings();if(auth.mode!=="live"||!publicGrowthEnabled(auth)||!uid.safeParse(site).success)return null;
 try{const r=await publicSiteClient(auth).rpc("sitovela_growth_public",{s:site,k:kind,l:lang,slug});const p=schema.safeParse(r.data);return !r.error&&p.success?p.data:null}catch{return null}
}
export async function publicGrowthFlags(site:string){const auth=getAuthSettings(),v=await load(site,"flags","it","",flags);return v?{...v,checkout:v.checkout&&checkoutEnabled(auth),analytics:v.analytics&&analyticsEnabled(auth)}:null}
export const publicStore=(site:string,lang:string)=>checkoutEnabled(getAuthSettings())?load(site,"store",lang,"",storeProducts):Promise.resolve(null);
export const publicMenu=(site:string,lang:string)=>load(site,"menu",lang,"",menu);
export const publicBlog=(site:string,lang:string)=>load(site,"blog",lang,"",blogIndex);
export const publicPost=(site:string,lang:string,slug:string)=>load(site,"blog",lang,slug,blogPost);
export const publicSeo=(site:string,lang:string,slug:string)=>load(site,"seo",lang,slug,seo);
