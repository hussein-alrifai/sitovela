import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages,getTranslations,setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { localizedMetadata } from "@/i18n/metadata";
import { Breadcrumbs } from "@/components/public-content";
import { SiteFooter } from "@/components/site-footer";
import { TemplateGallery,GalleryFallback } from "@/components/template-gallery";
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"gallery"});
 return localizedMetadata(locale,"/templates",t("title"),t("description"));
}
export default async function GalleryPage({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const t=await getTranslations("gallery"),pub=await getTranslations("public"),n=await getTranslations("nav");
 const messages=await getMessages({locale});
 return <><main id="main-content" className="template-gallery-page">
 <Breadcrumbs label={pub("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("templates")}]}/>
 <header className="gallery-stage"><div className="shell gallery-stage-inner"><p className="gallery-kicker"><span/>{t("preview")}</p><h1>{t("headline")}</h1><p>{t("description")}</p><a className="pricing-stage-link" href="#gallery">{t("title")} ↓</a></div></header>
 <NextIntlClientProvider locale={locale} messages={{gallery:messages.gallery}}><Suspense fallback={<GalleryFallback/>}><TemplateGallery/></Suspense></NextIntlClientProvider>
 <div className="shell template-gallery-note"><p>{t("planNote")}</p><p>{t("future")}</p></div>
 </main><SiteFooter/></>;
}
