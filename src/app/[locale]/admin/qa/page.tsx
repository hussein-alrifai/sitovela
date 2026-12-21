import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {setRequestLocale} from "next-intl/server";
import {isLocale} from "@/i18n/routing";
import {getAuthSettings} from "@/server/auth-settings";
import {qaEnabled} from "@/server/qa-settings";
import {adminGate,adminPorts} from "@/server/admin-intake";
import {browserDataClient} from "@/server/auth-clients";
import {QaCentre} from "@/components/qa-centre";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const auth=getAuthSettings();if(auth.mode!=="live"||!qaEnabled(auth))notFound();
 const jar=await cookies();if(await adminGate(adminPorts(browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:()=>{}})))!=="allowed")redirect("/"+locale+"/admin");
 return <QaCentre locale={locale}/>;
}
