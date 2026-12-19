"use client";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { type Locale, locales } from "@/i18n/routing";
import { ThemeControl } from "./theme-control";
import { brand } from "@/config/brand";
export function SiteHeader({locale}: {locale: Locale}) {
  const t = useTranslations("nav");
  const path = usePathname();
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="wordmark" aria-label={brand.name}>
          <span className="brand-mark" aria-hidden="true"><span/><span/></span>{brand.name}<span className="brand-dot">.</span>
        </Link>
        <nav className="main-nav" aria-label={locale === "it" ? "Navigazione principale" : "Main navigation"}>
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>{t("home")}</Link>
          <Link href="/project" aria-current={path === "/project" ? "page" : undefined}>{t("project")}</Link>
          <Link href="/design" aria-current={path === "/design" ? "page" : undefined}>{t("design")}</Link>
        </nav>
        <div className="header-tools"><ThemeControl/>
        <div className="language-control" aria-label={t("language")}>
          {locales.map(lang => <Link key={lang} href={path} locale={lang} hrefLang={lang} lang={lang}
            aria-label={lang === "it" ? "Italiano" : "English"} aria-current={locale === lang ? "true" : undefined}
            className={locale === lang ? "selected" : undefined}>{lang.toUpperCase()}</Link>)}
        </div></div>
      </div>
    </header>
  );
}
