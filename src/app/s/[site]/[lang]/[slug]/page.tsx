import {notFound} from "next/navigation";
import {uid,slugSchema,siteLocales,type SiteLocale} from "@/config/site-builder";
import {readPublishedSite} from "@/server/site-public";
import {readPublicTools} from "@/server/public-tools";
import {getAuthSettings} from "@/server/auth-settings";
import {WebsiteRenderer} from "@/components/website-renderer";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const runtime="nodejs";
type Props={params:Promise<{site:string;lang:string;slug:string}>};
async function resolve(params:Props["params"]){
 const {site,lang,slug}=await params;if(!uid.safeParse(site).success||!siteLocales.includes(lang as SiteLocale)||!slugSchema.safeParse(slug).success)return null;
 const doc=await readPublishedSite(site),page=doc?.pages.find(p=>p.locale===lang&&p.slug===slug);return doc&&page?{site,doc,page}:null;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{const r=await resolve(params);return r?{title:r.page.title+" | "+r.doc.brand.name,description:r.page.description,robots:{index:false,follow:false}}:{title:"Site unavailable",robots:{index:false,follow:false}}}
export default async function PublishedPage({params}:Props){const r=await resolve(params);if(!r)notFound();const tools=await readPublicTools(r.site),auth=getAuthSettings();return <WebsiteRenderer site={r.site} document={r.doc} page={r.page} published tools={tools&&auth.mode==="live"?{booking:tools.booking,catalog:tools.catalog,origin:auth.origin}:undefined}/>}
