import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { DesignShowcase } from "@/components/design-showcase";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui";
import { brand } from "@/config/brand";

export default async function DesignPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("design");
  return <>
    <main className="shell design-page" id="main-content">
      <header className="design-intro">
        <Badge tone="info">V{brand.version}</Badge>
        <h1>{t("title")}</h1>
        <p>{t("description")}</p>
      </header>
      <DesignShowcase/>
    </main>
    <SiteFooter/>
  </>;
}
