import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { isLocale, locales } from "@/i18n/routing";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "../globals.css";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };
export function generateStaticParams() { return locales.map(locale => ({locale})); }
export const dynamicParams = false;
export async function generateMetadata({params}: Pick<Props, "params">): Promise<Metadata> {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations({locale, namespace: "meta"});
  return {
    title: t("title", {brand: brand.name}),
    description: t("description", {brand: brand.name}),
    robots: { index: false, follow: false }
  };
}
export default async function LocaleLayout({children, params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <ThemeProvider><NextIntlClientProvider>
          <a className="skip-link" href="#main-content">{t("skip")}</a>
          <SiteHeader locale={locale}/>
          {children}
        </NextIntlClientProvider></ThemeProvider>
      </body>
    </html>
  );
}
