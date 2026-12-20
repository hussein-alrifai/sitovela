import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {isLocale} from "@/i18n/routing";
import {setRequestLocale} from "next-intl/server";
import {getAuthSettings} from "@/server/auth-settings";
import {adminEnabled,adminGate,adminPorts} from "@/server/admin-intake";
import {operationsEnabled} from "@/server/operations-settings";
import {browserDataClient} from "@/server/auth-clients";
import {OperationsAdmin} from "@/components/operations-admin";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const auth=getAuthSettings();if(auth.mode!=="live"||!adminEnabled(auth)||!operationsEnabled(auth))notFound();
 const jar=await cookies(),ports=adminPorts(browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:()=>{}}));
 if(await adminGate(ports)!=="allowed")redirect("/"+locale+"/admin");
 return <OperationsAdmin locale={locale}/>;
}
