import {localizedMetadata} from "@/i18n/metadata";
import {LegalDocument} from "@/components/legal-document";
import {isLocale} from "@/i18n/routing";
import {notFound} from "next/navigation";
import {setRequestLocale} from "next-intl/server";
import {z} from "zod";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(!isLocale(locale))notFound();return localizedMetadata(locale,"/cookies",locale==="it"?"Informazioni sui cookie":"Cookie information",locale==="it"?"Informazioni cookie per il test controllato di SitoConTe.":"Cookie information for SitoConTe’s controlled test environment.");}
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const email=z.email().safeParse(process.env.LEGAL_CONTACT_EMAIL);
 return <LegalDocument locale={locale} kind="cookies" contact={email.success?email.data:undefined} reviewed={process.env.LEGAL_TEST_NOTICE_REVIEWED==="true"&&email.success}/>;
}
