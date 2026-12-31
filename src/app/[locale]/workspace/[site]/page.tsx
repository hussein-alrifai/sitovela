import {cookies} from "next/headers";
import {getMessages,getTranslations,setRequestLocale} from "next-intl/server";
import {NextIntlClientProvider} from "next-intl";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {getAuthSettings} from "@/server/auth-settings";
import {builderOptions} from "@/server/builder-settings";
import {browserDataClient} from "@/server/auth-clients";
import {verifyBuilderUser,readBuilderSnapshot} from "@/server/builder-intake";
import {uid,starterDocument} from "@/config/site-builder";
import {SiteEditor} from "@/components/site-editor";
import {Link} from "@/i18n/navigation";
import {readableAddress} from "@/server/site-alias";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"SitoConTe — Website editor",robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function EditorPage({params}:{params:Promise<{locale:string;site:string}>}){
 const {locale,site}=await params;if(!isLocale(locale)||!uid.safeParse(site).success)notFound();setRequestLocale(locale);
 const settings=getAuthSettings(),options=builderOptions(settings);
 if(settings.mode!=="live"||!options.enabled)notFound();
 const jar=await cookies(),client=browserDataClient(settings,{getAll:()=>jar.getAll(),setAll:()=>{}});
 if(!await verifyBuilderUser(client))redirect("/"+locale+"/login?reason=account");
 const snapshot=await readBuilderSnapshot(client,site);if(!snapshot)notFound();
 const aliasResult=await client.rpc("sitovela_site_alias_read",{s:site});
 const alias=readableAddress.safeParse(aliasResult.data);
 const t=await getTranslations("builder"),messages=await getMessages({locale}),doc=snapshot.document??starterDocument("studio",snapshot.name,snapshot.default_locale);
 return <main id="main-content" className="builder-area"><div className="builder-top"><div><Link href={{pathname:"/workspace",query:{workspace:snapshot.workspace_id}}} prefetch={false} className="builder-back">{t("backWorkspace")}</Link><h1>{snapshot.name}</h1></div><span className="admin-pill">{t("plans."+snapshot.plan)} · {t("roles."+snapshot.role)}</span></div><NextIntlClientProvider locale={locale} messages={{builder:messages.builder}}><SiteEditor initial={snapshot} initialDoc={doc} locale={locale} mediaEnabled={options.media} publishEnabled={options.publish} publicAlias={alias.success?alias.data:null}/></NextIntlClientProvider></main>;
}
