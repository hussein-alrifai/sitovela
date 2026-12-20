import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages,getTranslations,setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { localizedMetadata } from "@/i18n/metadata";
import { Breadcrumbs } from "@/components/public-content";
import { SiteFooter } from "@/components/site-footer";
import { PricingExperience, PricingFallback, PlanComparison } from "@/components/pricing-experience";
import { ArrowDown, Plus } from "lucide-react";

type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"pricing"});
 return localizedMetadata(locale,"/pricing",t("title"),t("description"));
}
export default async function PricingPage({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const t=await getTranslations("pricing"),p=await getTranslations("public"),n=await getTranslations("nav");
 const messages=await getMessages({locale});
 return <><main id="main-content" className="pricing-page">
  <Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("pricing")}]}/>
  <header className="pricing-stage">
   <div className="shell pricing-stage-inner">
    <p className="pricing-stage-label"><span/>{t("preview")}</p>
    <h1>{t("headline")}</h1>
    <p className="pricing-stage-description">{t("description")}</p>
    <a className="pricing-stage-link" href="#plans">{t("choosePlan")} <ArrowDown size={17} aria-hidden="true"/></a>
   </div>
  </header>
  <NextIntlClientProvider locale={locale} messages={{pricing:messages.pricing,project:messages.project,landing:{pricing:messages.landing.pricing}}}>
   <Suspense fallback={<PricingFallback locale={locale}/>}><PricingExperience locale={locale}/></Suspense>
   <PlanComparison locale={locale}/>
  </NextIntlClientProvider>
  <section className="shell pricing-section pricing-faq">
   <h2>{t("qaTitle")}</h2><div className="pricing-faq-grid">{([1,2,3,4] as const).map(i=><details key={i}><summary>{t(`qa${i}`)}<Plus size={18} aria-hidden="true"/></summary><p>{t(`qa${i}a`)}</p></details>)}</div>
  </section>
 </main><SiteFooter/></>;
}
