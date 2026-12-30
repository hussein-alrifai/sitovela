"use client";
import {useRef,useState,useSyncExternalStore} from "react";
import {useTranslations} from "next-intl";
import {ArrowRight,Eye,EyeOff,Info,CheckCircle2} from "lucide-react";
import {authRequestSchema,authResultKeys,type AuthOperation,type AuthPage,type AuthResult} from "@/config/auth";
import {Link} from "@/i18n/navigation";
import type {Locale} from "@/i18n/routing";
const subscribe=()=>()=>{},client=()=>true,server=()=>false;
export const useHydrated=()=>useSyncExternalStore(subscribe,client,server);
export async function sendAuth(payload:unknown):Promise<AuthResult>{
 const valid=authRequestSchema.safeParse(payload);if(!valid.success)return "invalid";
 try{
  const response=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(valid.data),signal:AbortSignal.timeout(24000),cache:"no-store"});
  const data=await response.json();
  if((authResultKeys as readonly string[]).includes(data?.status))return data.status;
  return "unavailable";
 }catch{return "unavailable"}
}
function PasswordField({name,label,autocomplete,minLength}:{name:string;label:string;autocomplete:string;minLength?:number}){
 const [show,setShow]=useState(false),t=useTranslations("auth");
 return <label className="auth-field">{label}<span className="auth-password-wrap">
  <input name={name} type={show?"text":"password"} autoComplete={autocomplete} required minLength={minLength} maxLength={name==="password"&&autocomplete==="current-password"?256:72}/>
  <button type="button" className="auth-password-toggle" aria-label={t(show?"hidePassword":"showPassword",{field:label})} aria-pressed={show} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button>
 </span></label>
}
const operationFor:Record<AuthPage,AuthOperation>={"login":"login","register":"register","verify-email":"verify","forgot-password":"forgot","reset-password":"reset"};
export function AuthForm({locale,page,mode,required,localLogout,privacyUrl,registrationPaused=false}:{locale:Locale;page:AuthPage;mode:"demo"|"live"|"disabled";required?:boolean;localLogout?:boolean;privacyUrl?:string;registrationPaused?:boolean}){
 const t=useTranslations("auth"),hydrated=useHydrated();
 const [busy,setBusy]=useState(false),[result,setResult]=useState<AuthResult|null>(null);
 const form=useRef<HTMLFormElement>(null),feedback=useRef<HTMLDivElement>(null),lock=useRef(false);
 const ready=hydrated&&mode==="live"&&!busy&&!registrationPaused;
 const isRegister=page==="register",isLogin=page==="login",isVerify=page==="verify-email",isForgot=page==="forgot-password",isReset=page==="reset-password";
 const hasPassword=isLogin||isRegister||isReset;
 const showReceipt=result==="check_email"||result==="password_changed"||result==="password_changed_local";
 function focusFeedback(){setTimeout(()=>feedback.current?.focus(),0)}
 async function submit(event?:React.FormEvent<HTMLFormElement>,resend=false){
  event?.preventDefault();if(!ready||lock.current||!form.current)return;
  const values=new FormData(form.current),email=values.get("email");
  const operation=resend?"resend":operationFor[page];
  const base={operation,locale,email};
  let payload:Record<string,unknown>=base;
  if(operation==="login")payload={...base,password:values.get("password")};
  if(operation==="register")payload={...base,name:values.get("name"),business:values.get("business"),password:values.get("password"),confirmation:values.get("confirmation"),acknowledged:values.get("acknowledged")==="on"};
  if(operation==="verify")payload={...base,code:values.get("code")};
  if(operation==="reset")payload={...base,code:values.get("code"),mfaCode:values.get("mfaCode")||undefined,password:values.get("password"),confirmation:values.get("confirmation")};
  lock.current=true;setBusy(true);setResult(null);
  try{
   const status=await sendAuth(payload);
   if(status==="signed_in"){window.location.replace("/"+locale+"/account");return}
   setResult(status);
   if(["check_email","password_changed","password_changed_local"].includes(status))form.current?.reset();
  }finally{lock.current=false;setBusy(false);focusFeedback()}
 }
 return <>
  <div className="auth-panel-heading"><h2>{t(`pages.${page}.title`)}</h2><p>{t(`pages.${page}.intro`)}</p></div>
  {localLogout&&<div className="auth-notice"><Info size={19}/><p>{t("results.signed_out_local")}</p></div>}{required&&<div className="auth-notice"><Info size={19}/><p>{t("accountRequired")}</p></div>}
  {mode!=="live"&&<div className="auth-notice" data-testid="auth-mode"><Info size={20}/><div><strong>{t(mode==="demo"?"demoTitle":"disabledTitle")}</strong><p>{t(mode==="demo"?"demoBody":"disabledBody")}</p></div></div>}
  {registrationPaused&&<div className="auth-notice" role="status"><Info size={20}/><p>{t("results.registration_closed")}</p></div>}
  {showReceipt&&result?<div className="auth-receipt" data-testid="auth-receipt" ref={feedback} tabIndex={-1} role="status"><CheckCircle2 size={29}/><h3>{t(`results.${result}`)}</h3>
   {result==="check_email"?<><p>{t(isForgot?"recoveryCheck":"verifyCheck")}</p><Link className="button button-primary auth-submit" href={isForgot?"/reset-password":"/verify-email"}>{t(isForgot?"enterRecovery":"enterVerify")} <ArrowRight size={17}/></Link><button className="button button-ghost" type="button" onClick={()=>setResult(null)}>{t("backForm")}</button></>:<Link className="button button-primary auth-submit" href="/login">{t("backLogin")} <ArrowRight size={17}/></Link>}
  </div>:<form method="post" action="/api/auth" ref={form} onSubmit={submit} className="auth-form">
   <fieldset disabled={!ready} className="auth-form-fields">
    {isRegister&&<><label className="auth-field">{t("name")}<input name="name" autoComplete="name" maxLength={100} required/></label><label className="auth-field">{t("business")}<input name="business" autoComplete="organization" maxLength={120} required/></label></>}
    <label className="auth-field">{t("email")}<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
    {(isVerify||isReset)&&<label className="auth-field">{t("code")}<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} minLength={6} required/><small>{t("codeHint")}</small></label>}
    {isReset&&<label className="auth-field">{t("recoveryMfaCode")}<input name="mfaCode" type="text" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} minLength={6}/><small>{t("recoveryMfaHint")}</small></label>}
    {hasPassword&&<PasswordField name="password" label={t(isReset?"newPassword":"password")} autocomplete={isLogin?"current-password":"new-password"} minLength={isLogin?undefined:12}/>}
    {(isRegister||isReset)&&<><PasswordField name="confirmation" label={t("confirmPassword")} autocomplete="new-password" minLength={12}/><p className="auth-help">{t("passwordHint")}</p></>}
    {isRegister&&<label className="auth-ack"><input type="checkbox" name="acknowledged" required/><span>{t("privacyRead")} {privacyUrl?<a href={privacyUrl} target="_blank" rel="noopener noreferrer">{t("privacyNotice")}</a>:t("privacyNotice")}.</span></label>}
    {isLogin&&<Link className="auth-inline-link" href="/forgot-password">{t("forgotLink")}</Link>}
    <button className="button button-primary auth-submit" type="submit">{busy?t("working"):t(`pages.${page}.button`)} <ArrowRight size={17}/></button>
    {isVerify&&<button type="button" className="button button-secondary auth-submit" onClick={()=>submit(undefined,true)}>{t("resend")}</button>}
   </fieldset>
   {!hydrated&&<p className="auth-help">{t("noJs")}</p>}
   {result&&<div className="auth-error" ref={feedback} role="alert" tabIndex={-1}>{t(`results.${result}`)}</div>}
  </form>}
  <div className="auth-links">
   {isLogin?<><span>{t("noAccount")} <Link href="/register">{t("createAccount")}</Link></span><Link href="/verify-email">{t("alreadyCode")}</Link></>:
    isRegister?<><span>{t("existingAccount")} <Link href="/login">{t("backLogin")}</Link></span><Link href="/verify-email">{t("alreadyCode")}</Link></>:
    isVerify?<><Link href="/register">{t("createAccount")}</Link><Link href="/login">{t("backLogin")}</Link></>:
    isForgot?<><Link href="/reset-password">{t("alreadyCode")}</Link><Link href="/login">{t("backLogin")}</Link></>:
    <><Link href="/forgot-password">{t("newRecovery")}</Link><Link href="/login">{t("backLogin")}</Link></>}
  </div>
 </>;
}
