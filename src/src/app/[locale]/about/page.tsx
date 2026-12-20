import { getTranslations,setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { About } from "@/components/public-content";
import { localizedMetadata } from "@/i18n/metadata";
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"public"});
 return localizedMetadata(locale,"/about",t("about.title"),t("about.description"));
}
export default async function Page({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 return <About/>;
}
