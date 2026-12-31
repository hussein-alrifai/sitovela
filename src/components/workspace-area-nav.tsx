import Link from "next/link";
import {workspaceHome,workspaceActions} from "@/config/workspace-dashboard";
import type {AccessWorkspace} from "@/config/workspaces";
import type {Locale} from "@/i18n/routing";

export function WorkspaceAreaNav({workspace:w,locale,area,growth}:{workspace:AccessWorkspace;locale:Locale;area:"operations"|"growth";growth:boolean}){
 const t=(en:string,it:string)=>locale==="it"?it:en;
 const target=workspaceActions(w,locale,true,growth).find(a=>a.key===(area==="operations"?"analytics":"managed"));
 return <nav className="shell sv-area-nav" aria-label={t("Business navigation","Navigazione attività")}><Link href={workspaceHome(locale,w.id)}>{t("Workspace overview","Panoramica area di lavoro")}</Link><span aria-current="page">{area==="operations"?t("Business operations","Gestione operativa"):t("Commerce & growth","Commercio e crescita")}</span>{target&&<Link href={target.href}>{area==="operations"?t("Commerce & growth","Commercio e crescita"):t("Operations modules","Moduli operativi")}</Link>}<Link href={"/"+locale+"/account"}>{t("Account & security","Account e sicurezza")}</Link></nav>;
}
