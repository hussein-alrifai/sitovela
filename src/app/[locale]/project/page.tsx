import { localizedMetadata } from "@/i18n/metadata";
import { formatCalendarDate,formatStorageMb } from "@/i18n/format";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { brand } from "@/config/brand";
import { plans, divisions, formatEuro } from "@/config/catalog";
import { roadmap } from "@/config/roadmap";
import { isLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site-footer";
import { Badge, Card, buttonClass } from "@/components/ui";
import { notFound } from "next/navigation";

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"project"});
 return localizedMetadata(locale,"/project",t("title"),t("description"));
}
export default async function ProjectPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("project");
  const d = await getTranslations("divisions");
  return <>
    <main id="main-content" className="shell project-page">
      <section className="project-intro">
        <p className="status-pill"><span/> {t("status")} · V{brand.version}</p>
        <h1>{t("title")}</h1>
        <p>{t("description")}</p>
        <div className="release-grid">
          <Card className="release-card"><span className="muted">{t("current")}</span><h2>{t("foundation")}</h2><p>{t("completed")}</p><p className="release-date">{t("releaseDate",{date:formatCalendarDate(brand.releaseDate,locale)})}</p></Card>
          <Card className="release-card"><span className="muted">{t("next")}</span><h2>{t("nextTitle")}</h2></Card>
        </div>
      </section>
      <section className="project-section">
        <h2>{t("pricingTitle")}</h2>
        <p className="section-lead">{t("pricingNote")}</p>
        <Link className={buttonClass("secondary")} href="/pricing">{t("configurator")}</Link>
        <div className="plan-grid">
          {plans.map(plan => <Card className="plan-card" key={plan.id} data-testid={`plan-${plan.id}`}>
            <h3>{plan.id}</h3>
            <p className="plan-price">{formatEuro(plan.monthlyCents, locale)} <span>{t("monthly")}</span></p>
            <p>{formatEuro(plan.annualCents, locale)} {t("annual")}</p>
            <div className="divider"/>
            <p>{t("self")}</p>
            <p>{formatEuro(plan.managedSetupCents, locale)} · {t("setup")}</p>
            <ul><li>{t("pages", {count: plan.pages})}</li><li>{t("languages", {count: plan.siteLanguages})}</li><li>{t("team", {count: plan.teamMembers})}</li><li>{t("storage",{amount:formatStorageMb(plan.storageMb,locale)})}</li></ul>
          </Card>)}
        </div>
      </section>
      <section className="project-section">
        <h2>{t("modules")}</h2>
        <div className="division-grid">
          {divisions.map(id => <Card key={id} className="division-card"><strong><Link href={`/services/${id}`}>{d(id)}</Link></strong><Badge>{t("notActive")}</Badge></Card>)}
        </div>
      </section>
      <section className="project-section" id="roadmap">
        <h2>{t("roadmapTitle")}</h2><p className="section-lead">{t("roadmapIntro")}</p>
        <details className="roadmap" open>
          <summary>{t("allMilestones")}</summary>
          <ol>{roadmap.map(item => <li key={item.version}><span className="milestone-version">V{item.version}</span><span>{item[locale]}</span><span className={item.status === "included" ? "milestone-done" : "milestone-state"}>{item.status === "included" ? t("done") : t("planned")}</span></li>)}</ol>
        </details>
        <p className="gates">{t("gates")}</p>
        <Link className={buttonClass("secondary")} href="/">{t("return")}</Link>
      </section>
    </main>
    <SiteFooter/>
  </>;
}
