import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/routing";
import { ArrowUpRight, LayoutTemplate, WandSparkles, ShieldCheck } from "lucide-react";
import { Card, buttonClass } from "@/components/ui";
import { notFound } from "next/navigation";

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("home");
  return <>
    <main id="main-content">
      <section className="hero">
        <div className="hero-light" aria-hidden="true"/>
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-line"/>{t("eyebrow")}</div>
          <h1>{t("title")}<br/><span>{t("accent")}</span></h1>
          <p className="hero-description">{t("description")}</p>
          <div className="actions">
            <Link className={buttonClass("primary", "lg")} href="/project">{t("cta")} <ArrowUpRight size={17} aria-hidden="true"/></Link>
            <a className={buttonClass("secondary", "lg")} href="#model">{t("secondary")}</a>
          </div>
          <p className="preview-notice">{t("caption")}</p>
        </div>
      </section>
      <section id="model" className="section shell">
        <div className="section-heading"><h2>{t("modelTitle")}</h2><p>{t("modelIntro")}</p></div>
        <div className="model-grid">
          {(["self", "managed", "care"] as const).map((id, i) => <Card className="model-card" key={id}>
            <span className="model-symbol" aria-hidden="true">{i === 0 ? <LayoutTemplate size={22}/> : i === 1 ? <WandSparkles size={22}/> : <ShieldCheck size={22}/>}</span>
            <h3>{t(`${id}Title`)}</h3><p>{t(`${id}Description`)}</p>
          </Card>)}
        </div>
      </section>
    </main>
    <SiteFooter/>
  </>;
}
