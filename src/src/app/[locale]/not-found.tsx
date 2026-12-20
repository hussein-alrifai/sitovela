import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site-footer";
import { ArrowRight, CornerUpLeft } from "lucide-react";
import { buttonClass } from "@/components/ui";
export default async function NotFound(){
 const t=await getTranslations("error");
 return <><main id="main-content" className="shell error-page"><div className="error-number">404</div><h1>{t("title")}</h1><p>{t("description")}</p><div className="actions"><Link className={buttonClass("primary","lg")} href="/"><CornerUpLeft size={17} aria-hidden="true"/>{t("home")}</Link><Link href="/services" className={buttonClass("secondary","lg")}>{t("services")} <ArrowRight size={17} aria-hidden="true"/></Link></div></main><SiteFooter/></>;
}
