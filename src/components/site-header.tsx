"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Menu, X, ArrowUpRight } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { type Locale } from "@/i18n/routing";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeControl } from "./theme-control";
import { brand } from "@/config/brand";
import { serviceIds, serviceHref, solutionIds, solutionHref } from "@/config/public";
import { serviceIcons, solutionIcons } from "./public-icons";
type Group = "services" | "solutions";

export function SiteHeader({locale}: {locale: Locale}) {
  const path = usePathname();
  return <HeaderContent key={path} locale={locale} path={path}/>;
}
function HeaderContent({locale,path}:{locale:Locale;path:string}){
  const t=useTranslations("nav");
  const p=useTranslations("public");
  const [mobileOpen,setMobileOpen]=useState(false);
  const [open,setOpen]=useState<Group|null>(null);
  const header=useRef<HTMLElement>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  const serviceButton=useRef<HTMLButtonElement>(null);
  const solutionButton=useRef<HTMLButtonElement>(null);
  function close(){setOpen(null);setMobileOpen(false);}
  useEffect(()=>{
    function outside(e:PointerEvent){if(header.current&&!header.current.contains(e.target as Node)){setOpen(null);setMobileOpen(false);}}
    function key(e:KeyboardEvent){
      if(e.key!=="Escape")return;
      if(open){e.preventDefault();setOpen(null);(open==="services"?serviceButton:solutionButton).current?.focus();}
      else if(mobileOpen){e.preventDefault();setMobileOpen(false);toggle.current?.focus();}
    }
    function onMedia(e:MediaQueryListEvent){if(e.matches){setMobileOpen(false);setOpen(null);}}
    const mq=window.matchMedia("(min-width:1101px)");
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);mq.addEventListener("change",onMedia);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key);mq.removeEventListener("change",onMedia);};
  },[open,mobileOpen]);
  const active=(href:string)=>path===href?"page":undefined;
  const groupCurrent=(group:Group)=>path===`/${group}`||path.startsWith(`/${group}/`);
  return <header ref={header} className="site-header public-header">
    <div className="site-header-inner public-header-inner">
      <Link href="/" className="wordmark" aria-label={brand.name} onClick={close}>
        <span className="brand-mark" aria-hidden="true"><span/><span/></span>{brand.name}<span className="brand-dot">.</span>
      </Link>
      <button ref={toggle} className="mobile-nav-toggle" type="button" aria-label={mobileOpen?t("closeMenu"):t("openMenu")} aria-controls="public-nav" aria-expanded={mobileOpen}
        onClick={()=>{setMobileOpen(v=>!v);setOpen(null);}}>{mobileOpen?<X size={21}/>:<Menu size={23}/>}</button>
      <nav id="public-nav" className="public-nav" data-mobile-open={mobileOpen} aria-label={t("mainNavigation")}>
        <div className="nav-group">
          <button ref={serviceButton} type="button" className={`nav-trigger${groupCurrent("services")?" nav-active":""}`} aria-expanded={open==="services"} aria-controls="nav-services" onClick={()=>setOpen(v=>v==="services"?null:"services")}>{t("services")}<ChevronDown size={15} aria-hidden="true"/></button>
          <div className="nav-popover" id="nav-services" hidden={open!=="services"}>
            <Link href="/services" className="nav-overview-link" onClick={close} aria-current={active("/services")}>{t("allServices")} <ArrowUpRight size={16} aria-hidden="true"/></Link>
            <div className="nav-popover-grid">{serviceIds.map(id=>{const Icon=serviceIcons[id];return <Link key={id} href={serviceHref(id)} onClick={close} aria-current={active(serviceHref(id))}><span className="nav-entry-icon"><Icon size={19} aria-hidden="true"/></span><span>{p(`services.${id}.name`)}<small>{p(`services.${id}.short`)}</small></span></Link>;})}</div>
          </div>
        </div>
        <div className="nav-group">
          <button ref={solutionButton} type="button" className={`nav-trigger${groupCurrent("solutions")?" nav-active":""}`} aria-expanded={open==="solutions"} aria-controls="nav-solutions" onClick={()=>setOpen(v=>v==="solutions"?null:"solutions")}>{t("solutions")}<ChevronDown size={15} aria-hidden="true"/></button>
          <div className="nav-popover solutions-popover" id="nav-solutions" hidden={open!=="solutions"}>
            <Link href="/solutions" className="nav-overview-link" onClick={close} aria-current={active("/solutions")}>{t("allSolutions")} <ArrowUpRight size={16} aria-hidden="true"/></Link>
            <div className="nav-popover-grid">{solutionIds.map(id=>{const Icon=solutionIcons[id];return <Link key={id} href={solutionHref(id)} onClick={close} aria-current={active(solutionHref(id))}><span className="nav-entry-icon"><Icon size={18} aria-hidden="true"/></span><span>{p(`solutions.${id}.name`)}</span></Link>;})}</div>
          </div>
        </div>
        <Link href="/how-it-works" className="nav-link" onClick={close} aria-current={active("/how-it-works")}>{t("how")}</Link>
        <Link href="/templates" className="nav-link" onClick={close} aria-current={path==="/templates"||path.startsWith("/templates/")?"page":undefined}>{t("templates")}</Link>
        <Link href="/pricing" className="nav-link" onClick={close} aria-current={active("/pricing")}>{t("pricing")}</Link>
        <Link href="/contact" className="nav-link" onClick={close} aria-current={active("/contact")}>{t("contact")}</Link>
        <Link href="/account" className="nav-link nav-account" onClick={close} aria-current={active("/account")}>{t("account")}</Link>
        <Link href="/about" className="nav-link" onClick={close} aria-current={active("/about")}>{t("about")}</Link>
        <Link href="/project" className="nav-project-link" onClick={close} aria-current={active("/project")}>{t("project")}</Link>
      </nav>
      <div className="header-tools public-header-tools">
        <ThemeControl/>
        <LanguageSwitcher locale={locale} path={path} onNavigate={close}/>
      </div>
    </div>
  </header>;
}
