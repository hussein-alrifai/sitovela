import {notFound,redirect} from "next/navigation";
import {setRequestLocale} from "next-intl/server";
import {isLocale} from "@/i18n/routing";
import {getAuthSettings} from "@/server/auth-settings";
import {releaseEnabled} from "@/server/release-settings";
import {getAccountProfile} from "@/server/account-session";
import {ReleaseAccount} from "@/components/release-controls";
import {z} from "zod";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 if(!releaseEnabled(getAuthSettings()))notFound();
 if(!await getAccountProfile())redirect("/"+locale+"/login?reason=account");
 const contact=z.email().safeParse(process.env.LEGAL_CONTACT_EMAIL);
 return <ReleaseAccount locale={locale} contact={contact.success?contact.data:undefined}/>;
}
