import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
export default async function NotFound() {
  const t = await getTranslations("error");
  return <main className="shell section" id="main-content"><h1>{t("title")}</h1><p>{t("description")}</p><Link className="button primary" href="/">{t("home")}</Link></main>;
}
