import {localizedMetadata} from "@/i18n/metadata";
import {LegalDocument} from "@/components/legal-document";
import {isLocale} from "@/i18n/routing";
import {notFound} from "next/navigation";
import {setRequestLocale} from "next-intl/server";
import {z} from "zod";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(!isLocale(locale))notFound();return localizedMetadata(locale,"/privacy",locale==="it"?"Informativa sulla privacy":"Privacy notice",locale==="it"?"Informazioni privacy per il test controllato di SitoConTe.":"Privacy information for SitoConTe’s controlled test environment.");}
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const email=z.email().safeParse(process.env.LEGAL_CONTACT_EMAIL);
 return <LegalDocument locale={locale} kind="privacy" contact={email.success?email.data:undefined} reviewed={process.env.LEGAL_TEST_NOTICE_REVIEWED==="true"&&email.success}/>;
}
