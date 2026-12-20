import { getTranslations, getLocale } from "next-intl/server";
import { brand } from "@/config/brand";
import { Link } from "@/i18n/navigation";
import { serviceIds,serviceHref,solutionIds,solutionHref } from "@/config/public";
export async function SiteFooter(){
  const locale=await getLocale();const t=await getTranslations("home"),n=await getTranslations("nav"),p=await getTranslations("public");
  return <footer className="public-footer">
    <div className="shell footer-top">
      <div className="footer-brand">
        <Link href="/" className="wordmark" aria-label={brand.name}><span className="brand-mark" aria-hidden="true"><span/><span/></span>{brand.name}<span className="brand-dot">.</span></Link>
        <p>{t("title")} {t("accent")}</p><small>{n("preview")}</small>
      </div>
      <nav aria-label={n("footerServices")} className="footer-column"><h2><Link href="/services">{n("services")}</Link></h2>{serviceIds.map(id=><Link key={id} href={serviceHref(id)}>{p(`services.${id}.name`)}</Link>)}</nav>
      <nav aria-label={n("footerSolutions")} className="footer-column"><h2><Link href="/solutions">{n("solutions")}</Link></h2>{solutionIds.map(id=><Link key={id} href={solutionHref(id)}>{p(`solutions.${id}.name`)}</Link>)}</nav>
      <nav aria-label={n("footerExplore")} className="footer-column"><h2>{n("explore")}</h2><Link href="/how-it-works">{n("how")}</Link><Link href="/templates">{n("templates")}</Link><Link href="/#demo">{n("demo")}</Link><Link href="/pricing">{n("pricing")}</Link><Link href="/#faq">{n("faq")}</Link><Link href="/contact">{n("contact")}</Link><Link href="/account">{n("account")}</Link><Link href="/about">{n("about")}</Link><Link href="/project">{n("project")}</Link><Link href="/design">{n("design")}</Link></nav>
    </div>
    <div className="shell footer-bottom"><span>{t("footer")}</span><nav className="legal-links" aria-label={locale==="it"?"Informazioni legali":"Legal information"}><Link href="/privacy">Privacy</Link><Link href="/cookies">Cookie</Link><Link href="/terms">{locale==="it"?"Condizioni":"Terms"}</Link></nav><span>V{brand.version}</span></div>
  </footer>;
}
