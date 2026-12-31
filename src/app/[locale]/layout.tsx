import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { globalClientMessages } from "@/i18n/messages";
import { businessTimeZone } from "@/i18n/format";
import { isLocale, locales } from "@/i18n/routing";
import { RouteScrollReset } from "@/components/route-scroll-reset";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "../globals.css";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };
export function generateStaticParams() { return locales.map(locale => ({locale})); }
export const dynamicParams = false;
export const metadata:Metadata={robots:{index:false,follow:false}};
export default async function LocaleLayout({children, params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  const messages=globalClientMessages(await getMessages({locale}) as import("@/i18n/messages").Messages);
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <ThemeProvider><NextIntlClientProvider locale={locale} timeZone={businessTimeZone} messages={messages}>
          <a className="skip-link" href="#main-content">{t("skip")}</a>
          <SiteHeader locale={locale}/>
          {children}
          <RouteScrollReset/>
        </NextIntlClientProvider></ThemeProvider>
      </body>
    </html>
  );
}
