"use client";
import {useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {useTranslations} from "next-intl";
import {ShieldCheck,LockKeyhole} from "lucide-react";
import {mfaResponseSchema,type MfaRequest,type MfaResponse} from "@/config/mfa";
import type {Locale} from "@/i18n/routing";
export function MfaPanel({aal2,locale,hydrated}:{aal2:boolean;locale:Locale;hydrated:boolean}){
 const t=useTranslations("workspace"),router=useRouter(),lock=useRef(false),[busy,setBusy]=useState(false),[result,setResult]=useState<MfaResponse|null>(null),[factorId,setFactorId]=useState(""),[code,setCode]=useState(""),[visible,setVisible]=useState(false);
 async function request(payload:MfaRequest){
  if(lock.current||!hydrated)return;lock.current=true;setBusy(true);
  try{const response=await fetch("/api/mfa",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(24000)});const body=mfaResponseSchema.safeParse(await response.json());const r:MfaResponse=body.success?body.data:{status:"unavailable"};
   if(r.status==="not_authenticated"){window.location.replace("/"+locale+"/login?reason=account");return}
   if(r.status==="verified"){setResult(r);setCode("");setFactorId("");setVisible(false);router.refresh();return}
   if(r.status==="factors"){setResult(r);setFactorId(r.factors[0]?.id??"");return}
   if(r.status==="enrolled"){setResult(r);setFactorId(r.factorId);return}
   // Preserve the temporary enrollment key on an incorrect code, not after successful verification.
   if(payload.operation==="verify"){setCode("");setError(r.status);return}setResult(r);
  }catch{if(payload.operation==="verify")setError("unavailable");else setResult({status:"unavailable"})}finally{lock.current=false;setBusy(false)}
 }
 const [error,setError]=useState<string|null>(null);
 if(aal2)return <div className="workspace-assurance" data-testid="aal2"><ShieldCheck size={18}/><span>{t("mfa.verified")}</span></div>;
 const factors=result?.status==="factors"?result.factors:[];
 const enrollment=result?.status==="enrolled"?result:null;
 return <div className="workspace-mfa"><div className="workspace-access-heading"><LockKeyhole size={19}/><strong>{t("mfa.title")}</strong></div><p>{t("mfa.body")}</p>
  {!result||["invalid","forbidden","unavailable","disabled","verified"].includes(result.status)?<button type="button" className="button button-secondary" disabled={!hydrated||busy} onClick={()=>{setError(null);void request({operation:"list"})}}>{t("mfa.start")}</button>:null}
  {result?.status==="factors"&&!factors.length&&!result.otherVerified&&<button type="button" disabled={busy} className="button button-secondary" onClick={()=>{setError(null);void request({operation:"enroll"})}}>{t("mfa.enroll")}</button>}
  {result?.status==="factors"&&result.otherVerified&&!factors.length&&<p className="auth-help">{t("mfa.other")}</p>}
  {enrollment&&<div className="workspace-code"><p>{t("mfa.setup")}</p><label className="auth-field">{t("mfa.key")}<input type={visible?"text":"password"} value={enrollment.secret} readOnly autoComplete="off"/></label><button type="button" className="button button-secondary" onClick={()=>setVisible(v=>!v)}>{t(visible?"mfa.hide":"mfa.show")}</button></div>}
  {(enrollment||factors.length>0)&&<form onSubmit={e=>{e.preventDefault();setError(null);void request({operation:"verify",factorId,code})}}><fieldset disabled={busy} className="auth-form-fields">
   {factors.length>1&&<label className="auth-field">{t("mfa.factor")}<select value={factorId} onChange={e=>setFactorId(e.target.value)}>{factors.map((f,i)=><option value={f.id} key={f.id}>{t("mfa.factorNumber",{number:i+1})}</option>)}</select></label>}
   <label className="auth-field">{t("mfa.code")}<input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required/></label><button type="submit" className="button button-primary">{t("mfa.verify")}</button>
  </fieldset></form>}
  {(error||result&&["invalid","forbidden","unavailable","disabled"].includes(result.status))&&<p role="alert" className="auth-error">{t("mfa.error")}</p>}
  {result?.status==="verified"&&<p role="status">{t("mfa.refresh")}</p>}
 </div>
}
