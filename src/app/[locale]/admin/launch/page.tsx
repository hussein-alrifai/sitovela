import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {setRequestLocale} from "next-intl/server";
import {isLocale} from "@/i18n/routing";
import {getAuthSettings} from "@/server/auth-settings";
import {qaEnabled} from "@/server/qa-settings";
import {adminGate,adminPorts} from "@/server/admin-intake";
import {browserDataClient} from "@/server/auth-clients";
import {LaunchCentre} from "@/components/launch-centre";
export const dynamic="force-dynamic";
export const metadata={title:"SitoConTe — Launch review",robots:{index:false,follow:false},referrer:"no-referrer"} as const;
export default async function Page({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;if(!isLocale(locale))notFound();setRequestLocale(locale);
 const auth=getAuthSettings();if(auth.mode!=="live"||!qaEnabled(auth))notFound();
 const jar=await cookies();if(await adminGate(adminPorts(browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:()=>{}})))!=="allowed")redirect("/"+locale+"/admin");
 return <LaunchCentre locale={locale}/>;
}
