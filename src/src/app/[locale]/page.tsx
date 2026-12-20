import { NextIntlClientProvider } from "next-intl";
import { localizedMetadata } from "@/i18n/metadata";
import { brand } from "@/config/brand";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/routing";
import { ArrowDown, ArrowRight, ArrowUpRight, LayoutTemplate, WandSparkles, ShieldCheck, Scissors, Utensils, BriefcaseBusiness, Camera, ShoppingBag, Wrench, Check, Plus, Monitor, Globe, CalendarDays, ShoppingCart } from "lucide-react";
import { Card, buttonClass } from "@/components/ui";
import { HomeDemo } from "@/components/home-demo";
import { Chrome, ConceptSite } from "@/components/home-preview";
import { concepts, industryIds, workflowIds, faqIds } from "@/config/home";
import { templateHref } from "@/config/templates";
import { plans, formatEuro } from "@/config/catalog";
import { notFound } from "next/navigation";

const industryIcons = [Scissors, Utensils, BriefcaseBusiness, Camera, ShoppingBag, Wrench];
export async function generateMetadata({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"meta"});
 return localizedMetadata(locale,"/",t("title",{brand:brand.name}),t("description",{brand:brand.name}));
}
export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const messages=await getMessages({locale});
  const l = await getTranslations("landing");
  const p = await getTranslations("project");
  const n = await getTranslations("nav");
  const pub = await getTranslations("public");
  const industryLinks = {salon:"/solutions/salons",restaurant:"/solutions/restaurants",professional:"/solutions/professionals",photography:"/solutions/photographers",retail:"/solutions/retail",services:"/solutions"} as const;
  const copy = (id: typeof concepts[number]["id"]) => ({headline:l(`concepts.${id}.headline`),tagline:l(`concepts.${id}.tagline`),action:l(`concepts.${id}.action`),about:l("concepts.about"),contact:l("concepts.contact")});
  return <>
    <main id="main-content" className="landing">
      <section className="cinema-hero">
        <div className="hero-grid shell">
          <div className="cinema-copy">
            <div className="hero-kicker"><span/>{l("hero.kicker")}</div>
            <h1>{t("title")} <span>{t("accent")}</span></h1>
            <p>{t("description")}</p>
            <div className="actions"><a className={buttonClass("primary","lg")} href="#how-it-works">{l("hero.start")} <ArrowUpRight size={18} aria-hidden="true"/></a><a className="hero-secondary" href="#templates">{l("hero.templates")} <ArrowRight size={17} aria-hidden="true"/></a></div>
            <p className="hero-note">{l("hero.note")}</p>
          </div>
          <div className="hero-showcase" aria-label={l("hero.visual")} role="img">
            <div aria-hidden="true" className="hero-device-group">
              <Chrome address="forma.example" className="hero-browser"><ConceptSite concept="forma" copy={copy("forma")}/></Chrome>
              <div className="hero-phone"><div className="phone-notch"/><ConceptSite concept="forma" copy={copy("forma")} compact/></div>
              <div className="hero-float"><span><Globe size={20}/></span><div><strong>{l("hero.responsive")}</strong><small>{l("hero.responsiveSub")}</small></div></div>
            </div>
          </div>
        </div>
        <div className="hero-bottom shell"><span>{l("hero.market")}</span><a href="#demo">{l("hero.scroll")} <ArrowDown size={16} aria-hidden="true"/></a></div>
      </section>
      <section className="section shell landing-section" id="demo">
        <div className="landing-heading center"><h2>{l("demo.title")}</h2><p>{l("demo.intro")}</p></div>
        <NextIntlClientProvider messages={{landing:messages.landing}}><HomeDemo/></NextIntlClientProvider>
      </section>
      <section id="industries" className="section landing-section landing-alt"><div className="shell">
        <div className="landing-heading"><h2>{l("industries.title")}</h2><p>{l("industries.intro")}</p></div>
        <div className="industry-grid">{industryIds.map((id,i)=>{const Icon=industryIcons[i];return <Card key={id} className="industry-card"><span className="industry-icon"><Icon size={22} aria-hidden="true"/></span><h3><Link href={industryLinks[id]}>{l(`industries.${id}.title`)}</Link></h3><p>{l(`industries.${id}.description`)}</p></Card>})}</div><Link href="/solutions" className="public-text-link more-link">{n("allSolutions")} <ArrowRight size={16} aria-hidden="true"/></Link>
      </div></section>
      <section id="how-it-works" className="section shell landing-section">
        <div className="landing-heading"><h2>{t("modelTitle")}</h2><p>{t("modelIntro")}</p></div>
        <div id="model" className="path-grid">
          <Card className="path-card"><LayoutTemplate size={32} aria-hidden="true"/><h3>{t("selfTitle")}</h3><p>{t("selfDescription")}</p><a href="#templates">{l("paths.self")} <ArrowRight size={17} aria-hidden="true"/></a></Card>
          <Card className="path-card path-managed"><WandSparkles size={32} aria-hidden="true"/><h3>{t("managedTitle")}</h3><p>{t("managedDescription")}</p><Link href="/pricing?creation=managed#configure">{l("paths.managed")} <ArrowRight size={17} aria-hidden="true"/></Link></Card>
        </div>
        <ol className="workflow">{workflowIds.map((id,i)=><li key={id}><span className="workflow-number">{i+1}</span><div><h3>{l(`workflow.${id}.title`)}</h3><p>{l(`workflow.${id}.description`)}</p></div></li>)}</ol>
        <div className="care-strip"><ShieldCheck size={27} aria-hidden="true"/><div><h3>{t("careTitle")}</h3><p>{t("careDescription")}</p><Link className="public-text-link more-link" href="/services/care">{pub("actions.service",{name:pub("services.care.name")})} <ArrowRight size={16} aria-hidden="true"/></Link></div></div>
      </section>
      <section id="templates" className="section landing-section landing-alt"><div className="shell">
        <div className="landing-heading"><h2>{l("templates.title")}</h2><p>{l("templates.intro")}</p></div>
        <div className="template-grid">{concepts.map(c=><article key={c.id} className="template-card"><div className="template-preview" aria-hidden="true"><ConceptSite concept={c.id} copy={copy(c.id)}/></div><div className="template-info"><div><h3><Link href={templateHref(c.id)}>{c.brand}</Link></h3><p>{l(`concepts.${c.id}.industry`)}</p></div><span>{l("templates.concept")}</span></div></article>)}</div>
        <p className="templates-note">{l("templates.note")} <Link href="/templates">{l("templates.gallery")} <ArrowUpRight size={15} aria-hidden="true"/></Link></p>
      </div></section>
      <section id="pricing" className="section shell landing-section">
        <div className="landing-heading center"><h2>{l("pricing.title")}</h2><p>{l("pricing.intro")}</p></div>
        <div className="landing-prices">{plans.map((plan,i)=><Card key={plan.id} className={`landing-price${i===1?" featured-plan":""}`} data-testid={`home-plan-${plan.id}`}>
          <div className="price-icon">{i===0?<Monitor size={21}/>:i===1?<CalendarDays size={21}/>:<ShoppingCart size={21}/>}</div>
          <h3>{plan.id}</h3><p>{l(`pricing.${plan.id}`)}</p>
          <div className="landing-price-amount">{formatEuro(plan.monthlyCents,locale)} <small>{p("monthly")}</small></div>
          <p className="annual-price">{formatEuro(plan.annualCents,locale)} {p("annual")}</p>
          <ul>{[p("pages",{count:plan.pages}),p("languages",{count:plan.siteLanguages}),p("team",{count:plan.teamMembers}), ...(plan.booking?[l("pricing.booking")]:[]),...(plan.commerce?[l("pricing.commerce",{count:plan.productLimit})]:[])].map(feature=><li key={feature}><Check size={16} aria-hidden="true"/>{feature}</li>)}</ul>
          <p className="managed-price">{formatEuro(plan.managedSetupCents,locale)} · {p("setup")}<br/>{p("self")}</p>
          <Link className={buttonClass(i===1?"primary":"secondary")} href={`/pricing?plan=${plan.id}#configure`}>{l("pricing.details")} <ArrowRight size={16} aria-hidden="true"/></Link>
        </Card>)}</div>
        <p className="price-note">{p("pricingNote")}</p>
      </section>
      <section id="portfolio" className="section shell landing-portfolio" aria-labelledby="portfolio-title"><div><h2 id="portfolio-title">{l("portfolio.title")}</h2><p>{l("portfolio.description")}</p></div><Link href="/project" className="text-link">{t("cta")} <ArrowUpRight size={18} aria-hidden="true"/></Link></section>
      <section id="faq" className="section shell landing-section faq-section">
        <div className="landing-heading"><h2>{l("faq.title")}</h2><p>{l("faq.intro")}</p></div>
        <div className="faq-list">{faqIds.map(id=><details key={id}><summary>{l(`faq.${id}.q`)}<Plus size={19} aria-hidden="true"/></summary><p>{l(`faq.${id}.a`)}</p></details>)}</div>
      </section>
      <section className="landing-final"><div className="shell"><h2>{l("final.title")}</h2><p>{l("final.description")}</p><Link className={buttonClass("primary","lg")} href="/project">{l("final.cta")} <ArrowUpRight size={18} aria-hidden="true"/></Link></div></section>
    </main>
    <SiteFooter/>
  </>;
}
