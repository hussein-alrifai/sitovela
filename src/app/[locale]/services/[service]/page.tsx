import { getTranslations,setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { ServiceDetail } from "@/components/public-content";
import { serviceIds,isServiceId } from "@/config/public";
import { localizedMetadata } from "@/i18n/metadata";
type Props={params:Promise<{locale:string;service:string}>};
export const dynamicParams=true;
export function generateStaticParams(){return serviceIds.map(service=>({service}));}
export async function generateMetadata({params}:Props){
 const {locale,service}=await params;if(!isLocale(locale)||!isServiceId(service))notFound();
 const t=await getTranslations({locale,namespace:"public"});
 return localizedMetadata(locale,`/services/${service}`,t(`services.${service}.name`),t(`services.${service}.description`));
}
export default async function Page({params}:Props){
 const {locale,service}=await params;if(!isLocale(locale)||!isServiceId(service))notFound();setRequestLocale(locale);
 return <ServiceDetail id={service} locale={locale}/>;
}
