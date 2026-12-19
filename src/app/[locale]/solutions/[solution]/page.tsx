import { getTranslations,setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { SolutionDetail } from "@/components/public-content";
import { solutionIds,isSolutionId } from "@/config/public";
import { brand } from "@/config/brand";
type Props={params:Promise<{locale:string;solution:string}>};
export const dynamicParams=false;
export function generateStaticParams(){return solutionIds.map(solution=>({solution}));}
export async function generateMetadata({params}:Props){
 const {locale,solution}=await params;if(!isLocale(locale)||!isSolutionId(solution))notFound();
 const t=await getTranslations({locale,namespace:"public"});
 return {title:`${t(`solutions.${solution}.name`)} | ${brand.name}`,description:t(`solutions.${solution}.description`),robots:{index:false,follow:false}};
}
export default async function Page({params}:Props){
 const {locale,solution}=await params;if(!isLocale(locale)||!isSolutionId(solution))notFound();setRequestLocale(locale);
 return <SolutionDetail id={solution} locale={locale}/>;
}
