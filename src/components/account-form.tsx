"use client";
import {useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {useTranslations} from "next-intl";
import {LogOut,KeyRound,Save,CheckCircle2} from "lucide-react";
import {Link} from "@/i18n/navigation";
import {sendAuth,useHydrated} from "./auth-form";
import type {Locale} from "@/i18n/routing";
import type {AccountProfile} from "@/server/account-session";
import type {AuthResult} from "@/config/auth";
export function AccountForm({locale,profile}:{locale:Locale;profile:AccountProfile}){
 const t=useTranslations("auth"),router=useRouter(),hydrated=useHydrated();
 const [busy,setBusy]=useState(false),[result,setResult]=useState<AuthResult|null>(null);
 const [name,setName]=useState(profile.name),[business,setBusiness]=useState(profile.business);
 const lock=useRef(false),feedback=useRef<HTMLDivElement>(null);
 async function doAction(operation:"profile"|"logout"){
  if(!hydrated||lock.current)return;
  lock.current=true;setBusy(true);setResult(null);
  try{
   const status=await sendAuth(operation==="profile"?{operation,locale,name,business}:{operation,locale});
   if(status==="signed_out"){window.location.replace("/"+locale+"/login");return}
   if(status==="signed_out_local"){window.location.replace("/"+locale+"/login?notice=local");return}
   if(status==="not_authenticated"){window.location.replace("/"+locale+"/login?reason=account");return}
   setResult(status);
   if(status==="profile_saved")router.refresh();
  }finally{lock.current=false;setBusy(false);setTimeout(()=>feedback.current?.focus(),0)}
 }
 return <div className="account-controls">
  <div className="account-card"><h2>{t("profileTitle")}</h2><p>{t("profileBody")}</p>
   <form method="post" action="/api/auth" onSubmit={e=>{e.preventDefault();void doAction("profile")}}><fieldset disabled={busy||!hydrated} className="auth-form-fields">
    <label className="auth-field">{t("name")}<input name="name" autoComplete="name" value={name} onChange={e=>{setName(e.target.value);setResult(null)}} maxLength={100} required/></label>
    <label className="auth-field">{t("business")}<input name="business" autoComplete="organization" value={business} onChange={e=>{setBusiness(e.target.value);setResult(null)}} maxLength={120} required/></label>
    <label className="auth-field">{t("email")}<input type="email" readOnly value={profile.email}/><small>{t("emailReadOnly")}</small></label>
    <button type="submit" className="button button-primary"><Save size={17}/>{busy?t("working"):t("saveProfile")}</button>
   </fieldset></form>
   {result&&<div className={result==="profile_saved"?"auth-success":"auth-error"} role={result==="profile_saved"?"status":"alert"} tabIndex={-1} ref={feedback}>{result==="profile_saved"&&<CheckCircle2 size={19}/>} {t(`results.${result}`)}</div>}
  </div>
  <div className="account-card"><h2>{t("securityTitle")}</h2><p>{t("securityBody")}</p>
   <Link href="/forgot-password" className="button button-secondary"><KeyRound size={17}/>{t("changePassword")}</Link>
   <div className="account-rule"/>
   <button className="button button-secondary" disabled={!hydrated||busy} onClick={()=>doAction("logout")} type="button"><LogOut size={17}/>{t("logout")}</button>
   <p className="auth-help">{t("logoutHint")}</p>
  </div>
 </div>;
}
