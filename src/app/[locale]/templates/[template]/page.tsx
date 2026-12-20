import { NextIntlClientProvider } from "next-intl";
import { getMessages,getTranslations,setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { localizedMetadata } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";
import { Breadcrumbs } from "@/components/public-content";
import { SiteFooter } from "@/components/site-footer";
import { TemplateDemo } from "@/components/template-demo";
import { TemplateCard } from "@/components/template-gallery";
import { templateIds, templateDetails,templateHref,templatePlan,templatePricingHref,isTemplateId } from "@/config/templates";
import { leadHref } from "@/config/leads";
import { defaultEstimate } from "@/config/pricing";
import { ArrowRight,ArrowLeft } from "lucide-react";
type Props={params:Promise<{locale:string;template:string}>};
export const dynamicParams=true;
export function generateStaticParams(){return templateIds.map(template=>({template}))}
export async function generateMetadata({params}:Props){
 const {locale,template}=await params;if(!isLocale(locale)||!isTemplateId(template))notFound();
 const t=await getTranslations({locale,namespace:"gallery"});
 return localizedMetadata(locale,templateHref(template),templateDetails[template].name+" — "+t(`items.${template}.industry`),t(`items.${template}.description`));
}
export default async function TemplatePage({params}:Props){
 const {locale,template}=await params;if(!isLocale(locale)||!isTemplateId(template))notFound();setRequestLocale(locale);
 const t=await getTranslations("gallery"),pub=await getTranslations("public"),nav=await getTranslations("nav");
 const messages=await getMessages({locale}),item=templateDetails[template],plan=templatePlan(template);
 return <><main id="main-content" className="template-detail-page">
 <Breadcrumbs label={pub("labels.breadcrumb")} items={[{label:nav("home"),href:"/"},{label:nav("templates"),href:"/templates"},{label:item.name}]}/>
 <section className="shell template-detail-heading">
  <div><p className="gallery-kicker gallery-kicker-light"><span/>{t("preview")}</p><h1>{item.name}<span>.</span></h1><p className="template-industry">{t(`items.${template}.industry`)}</p><p className="template-description">{t(`items.${template}.description`)}</p></div>
  <div className="template-detail-actions"><span>{t("recommended",{plan:plan[0].toUpperCase()+plan.slice(1)})}</span><Link className="button button-primary button-lg" href={templatePricingHref(template)}>{t("configure")} <ArrowRight size={17}/></Link><Link href={leadHref("demo",{...defaultEstimate,template,plan})} className="button button-secondary">{t("requestDemo")} <ArrowRight size={16}/></Link><Link href="/templates" className="public-text-link"><ArrowLeft size={16}/> {t("back")}</Link></div>
 </section>
 <NextIntlClientProvider locale={locale} messages={{gallery:messages.gallery}}>
  <section className="shell template-demo-section"><p className="template-demo-warning">{t("demoNote")}</p><TemplateDemo id={template} locale={locale}/></section>
  <section className="shell related-templates"><div className="pricing-section-heading"><div><h2>{t("related")}</h2><p>{t("planNote")}</p></div><Link href="/templates" className="public-text-link">{t("gallery")} <ArrowRight size={16}/></Link></div>
   <div className="template-gallery-grid">{templateIds.filter(id=>id!==template).slice(0,3).map(id=><TemplateCard key={id} id={id}/>)}</div>
  </section>
 </NextIntlClientProvider>
 </main><SiteFooter/></>;
}
