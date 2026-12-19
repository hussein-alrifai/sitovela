import { getTranslations } from "next-intl/server";
import { brand } from "@/config/brand";
export async function SiteFooter() {
  const t = await getTranslations("home");
  return <footer className="site-footer"><span>{brand.name}. <span className="muted">{t("footer")}</span></span><span className="version">V{brand.version}</span></footer>;
}
