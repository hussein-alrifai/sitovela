import {notFound} from "next/navigation";
import {siteLocales,type SiteLocale} from "@/config/site-builder";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "../../../globals.css";
import type {Metadata} from "next";
export const metadata:Metadata={robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function CustomerSiteLayout({children,params}:{children:React.ReactNode;params:Promise<{site:string;lang:string}>}){
 const {lang}=await params;if(!siteLocales.includes(lang as SiteLocale))notFound();
 return <html lang={lang}><body style={{margin:0}}>{children}</body></html>;
}
