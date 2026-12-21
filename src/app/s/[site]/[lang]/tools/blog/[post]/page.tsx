import {notFound} from "next/navigation";
import {readPublishedSite} from "@/server/site-public";
import {publicPost,publicGrowthFlags} from "@/server/growth-public";
import {getAuthSettings} from "@/server/auth-settings";
import {GrowthView} from "@/components/growth-view";
export const dynamic="force-dynamic";
type Props={params:Promise<{site:string;lang:string;post:string}>};
async function resolve(params:Props["params"]){const {site,lang,post}=await params;if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post)||post.length>60)return null;const doc=await readPublishedSite(site);if(!doc?.pages.some(p=>p.locale===lang))return null;const data=await publicPost(site,lang,post);return data?{site,lang,doc,data}:null}
export async function generateMetadata({params}:Props){const r=await resolve(params);return {title:r?r.data.title+" | "+r.doc.brand.name:"Article unavailable",description:r?.data.excerpt,robots:{index:false,follow:false}}}
export default async function Page({params}:Props){const r=await resolve(params);if(!r)notFound();const flags=await publicGrowthFlags(r.site),auth=getAuthSettings();return <main className="shell legal-document growth-public"><a href={"/s/"+r.site+"/"+r.lang+"/tools/blog"}>← Blog</a><h1>{r.data.title}</h1><p>{r.data.excerpt}</p><article className="growth-article">{r.data.body}</article>{auth.mode==="live"&&flags?.analytics&&<GrowthView site={r.site} origin={auth.origin} page={r.lang+"/blog/"+r.data.slug}/>}</main>}
