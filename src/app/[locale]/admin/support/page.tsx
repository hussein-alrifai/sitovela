import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {setRequestLocale} from "next-intl/server";
import {getAuthSettings} from "@/server/auth-settings";
import {adminEnabled,adminGate,adminPorts} from "@/server/admin-intake";
import {growthEnabled} from "@/server/growth-settings";
import {browserDataClient} from "@/server/auth-clients";
import {SupportAdmin} from "@/components/support-admin";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const auth=getAuthSettings();if(auth.mode!=="live"||!adminEnabled(auth)||!growthEnabled(auth))notFound();
 const jar=await cookies();if(await adminGate(adminPorts(browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:()=>{}})))!=="allowed")redirect("/"+locale+"/admin");
 return <SupportAdmin locale={locale}/>;
}
