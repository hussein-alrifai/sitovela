import {notFound} from "next/navigation";
import {slugSchema,siteLocales,siteHref,imageHref,type SiteLocale} from "@/config/site-builder";
import {readPublishedAddress} from "@/server/site-public";
import {readPublicTools} from "@/server/public-tools";
import {getAuthSettings} from "@/server/auth-settings";
import {WebsiteRenderer} from "@/components/website-renderer";
import {publishedEnquiry} from "@/server/enquiry-settings";
import {publicGrowthFlags,publicSeo} from "@/server/growth-public";
import {GrowthView} from "@/components/growth-view";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const runtime="nodejs";
type Props={params:Promise<{site:string;lang:string;slug:string}>};
async function resolve(params:Props["params"]){
 const {site:address,lang,slug}=await params;if(!siteLocales.includes(lang as SiteLocale)||!slugSchema.safeParse(slug).success)return null;
 const r=await readPublishedAddress(address),page=r?.doc.pages.find(p=>p.locale===lang&&p.slug===slug);return r&&page?{...r,page}:null;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{const r=await resolve(params);if(!r)return {title:"Site unavailable",robots:{index:false,follow:false}};const seo=await publicSeo(r.site,r.page.locale,r.page.slug);const title=seo?.title??r.page.title+" | "+r.doc.brand.name,description=seo?.description??r.page.description,auth=getAuthSettings();const media=r.page.blocks.find(b=>b.media)?.media??r.doc.brand.logo,alt=r.page.blocks.find(b=>b.media===media)?.alt??r.doc.brand.name;return {title,description,robots:{index:false,follow:false},...(auth.mode==="live"?{openGraph:{type:"website",title,description,siteName:r.doc.brand.name,url:auth.origin+siteHref(r.site,r.page.locale,r.page.slug,r.address,r.doc.default_locale),...(media?{images:[{url:auth.origin+imageHref(r.site,media,true),alt}]}:{})},twitter:{card:media?"summary_large_image":"summary",title,description,...(media?{images:[auth.origin+imageHref(r.site,media,true)]}:{})}}:{})}}
export default async function PublishedPage({params}:Props){const r=await resolve(params);if(!r)notFound();const [tools,flags,enquiry]=await Promise.all([readPublicTools(r.site),publicGrowthFlags(r.site),publishedEnquiry(r.site)]),auth=getAuthSettings();return <><WebsiteRenderer site={r.site} address={r.address} document={r.doc} page={r.page} published tools={auth.mode==="live"&&(tools||flags||enquiry)?{booking:tools?.booking??false,catalog:tools?.catalog??false,menu:flags?.menu,blog:flags?.blog,enquiry,origin:auth.origin}:undefined}/>{auth.mode==="live"&&flags?.analytics&&<GrowthView site={r.site} origin={auth.origin} page={r.page.locale+"/"+r.page.slug}/>}</>}
