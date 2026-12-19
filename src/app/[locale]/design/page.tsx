import { NextIntlClientProvider } from "next-intl";
import { localizedMetadata } from "@/i18n/metadata";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { DesignShowcase } from "@/components/design-showcase";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui";
import { brand } from "@/config/brand";

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"design"});
 return localizedMetadata(locale,"/design",t("title"),t("description"));
}
export default async function DesignPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("design");
  const messages=await getMessages({locale});
  return <>
    <main className="shell design-page" id="main-content">
      <header className="design-intro">
        <Badge tone="info">V{brand.version}</Badge>
        <h1>{t("title")}</h1>
        <p>{t("description")}</p>
      </header>
      <NextIntlClientProvider messages={{design:messages.design}}><DesignShowcase/></NextIntlClientProvider>
    </main>
    <SiteFooter/>
  </>;
}
