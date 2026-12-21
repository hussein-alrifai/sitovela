import {notFound} from "next/navigation";
import {uid,slugSchema,siteLocales,type SiteLocale} from "@/config/site-builder";
import {readPublishedSite} from "@/server/site-public";
import {readPublicTools} from "@/server/public-tools";
import {getAuthSettings} from "@/server/auth-settings";
import {WebsiteRenderer} from "@/components/website-renderer";
import {publicGrowthFlags,publicSeo} from "@/server/growth-public";
import {GrowthView} from "@/components/growth-view";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const runtime="nodejs";
type Props={params:Promise<{site:string;lang:string;slug:string}>};
async function resolve(params:Props["params"]){
 const {site,lang,slug}=await params;if(!uid.safeParse(site).success||!siteLocales.includes(lang as SiteLocale)||!slugSchema.safeParse(slug).success)return null;
 const doc=await readPublishedSite(site),page=doc?.pages.find(p=>p.locale===lang&&p.slug===slug);return doc&&page?{site,doc,page}:null;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{const r=await resolve(params);if(!r)return {title:"Site unavailable",robots:{index:false,follow:false}};const seo=await publicSeo(r.site,r.page.locale,r.page.slug);return {title:seo?.title??r.page.title+" | "+r.doc.brand.name,description:seo?.description??r.page.description,robots:{index:false,follow:false}}}
export default async function PublishedPage({params}:Props){const r=await resolve(params);if(!r)notFound();const [tools,flags]=await Promise.all([readPublicTools(r.site),publicGrowthFlags(r.site)]),auth=getAuthSettings();return <><WebsiteRenderer site={r.site} document={r.doc} page={r.page} published tools={auth.mode==="live"&&(tools||flags)?{booking:tools?.booking??false,catalog:tools?.catalog??false,menu:flags?.menu,blog:flags?.blog,origin:auth.origin}:undefined}/>{auth.mode==="live"&&flags?.analytics&&<GrowthView site={r.site} origin={auth.origin} page={r.page.locale+"/"+r.page.slug}/>}</>}
