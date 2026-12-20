import {NextIntlClientProvider} from "next-intl";
import {getMessages,getTranslations,setRequestLocale} from "next-intl/server";
import {notFound} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {localizedMetadata} from "@/i18n/metadata";
import {Breadcrumbs} from "@/components/public-content";
import {SiteFooter} from "@/components/site-footer";
import {ContactForm} from "@/components/contact-form";
import {leadKindSchema,leadContext,leadEstimateQuery} from "@/config/leads";
import {getIntakeSettings} from "@/server/lead-settings";
import {ArrowDown,MessageCircle} from "lucide-react";
type Props={params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export const dynamic="force-dynamic";
export async function generateMetadata({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"contact"});
 return localizedMetadata(locale,"/contact",t("title"),t("description"));
}
export default async function ContactPage({params,searchParams}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const t=await getTranslations("contact"),pub=await getTranslations("public"),nav=await getTranslations("nav");
 const raw=await searchParams,query=new URLSearchParams();
 for(const [key,value] of Object.entries(raw))if(typeof value==="string")query.set(key,value);
 const kind=leadKindSchema.safeParse(query.get("kind")),estimate=leadContext(query),settings=getIntakeSettings();
 const messages=await getMessages({locale});
 return <><main id="main-content" className="contact-page">
  <Breadcrumbs label={pub("labels.breadcrumb")} items={[{label:nav("home"),href:"/"},{label:nav("contact")}]}/>
  <header className="contact-stage">
   <div className="shell contact-stage-inner"><div><p className="contact-stage-kicker"><MessageCircle size={17}/>{t("title")}</p><h1>{t("headline")}</h1><p>{t("description")}</p><a className="contact-stage-link" href="#enquiry">{t("start")} <ArrowDown size={16}/></a></div><div className="contact-stage-art" aria-hidden="true"><div className="contact-ring ring-one"/><div className="contact-ring ring-two"/><div className="contact-orb"><MessageCircle size={64} strokeWidth={1.2}/></div></div></div>
  </header>
  <NextIntlClientProvider locale={locale} messages={{contact:messages.contact,pricing:messages.pricing}}>
   <ContactForm locale={locale} initialKind={kind.success?kind.data:"contact"} context={estimate?leadEstimateQuery(estimate):""} mode={settings.mode} privacyUrl={settings.mode==="live"?settings.privacyUrl:undefined}/>
  </NextIntlClientProvider>
 </main><SiteFooter/></>;
}
