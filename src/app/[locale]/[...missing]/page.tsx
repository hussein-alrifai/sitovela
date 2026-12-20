import { notFound } from "next/navigation";
import { setRequestLocale,getTranslations } from "next-intl/server";
import { isLocale } from "@/i18n/routing";
import { brand } from "@/config/brand";
export const dynamicParams=true;
type Props={params:Promise<{locale:string;missing:string[]}>};
export async function generateMetadata({params}:Props){
 const {locale}=await params;if(!isLocale(locale))notFound();
 const t=await getTranslations({locale,namespace:"error"});
 return {title:`${t("title")} | ${brand.name}`,description:t("description"),robots:{index:false,follow:false}};
}
export default async function MissingPage({params}:Props) {
 const {locale}=await params;if(isLocale(locale))setRequestLocale(locale);
 notFound();
}
