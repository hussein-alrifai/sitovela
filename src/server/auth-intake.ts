import type {SupabaseClient,User} from "@supabase/supabase-js";
import {authRequestSchema,type AuthRequest,type AuthResult} from "../config/auth";
import {registrationOpen} from "./preview-controls";
import type {AuthSettings} from "./auth-settings";
type Auth=SupabaseClient["auth"];
export type AuthPorts={session:Pick<Auth,"signInWithPassword"|"getUser"|"verifyOtp"|"updateUser"|"signOut">;temporary:Pick<Auth,"signUp"|"resend"|"resetPasswordForEmail"|"verifyOtp"|"updateUser"|"signOut"|"getUser"|"mfa">;clear:()=>void};
type Outcome={status:AuthResult;http:number};
const outcome=(status:AuthResult,http=200):Outcome=>({status,http});
export function verifiedUser(user:User|null|undefined):user is User{return Boolean(user?.id&&user.email&&user.email_confirmed_at)}
function errorStatus(error:{status?:number;code?:string}|null|undefined,base:AuthResult):Outcome{
 if(error?.status===429)return outcome("rate_limited",429);
 if(error?.status&&error.status>=500)return outcome("unavailable",503);
 return outcome(base,400);
}
async function clearSession(ports:AuthPorts){try{await ports.session.signOut({scope:"local"})}catch{/* local cookies still cleared */}finally{ports.clear()}}
export async function executeAuth(input:AuthRequest,ports:AuthPorts):Promise<Outcome>{
 const {session,temporary}=ports;
 switch(input.operation){
  case "register":{
   const {data,error}=await temporary.signUp({email:input.email,password:input.password,options:{data:{full_name:input.name,business_name:input.business}}});
   // Confirmation must be enabled in the provider. Never issue an app session from signup.
   if(data?.session){await temporary.signOut({scope:"global"}).catch(()=>{});return outcome("configuration",503)}
   // Do not distinguish already-registered addresses from new addresses.
   if(error?.status===429)return outcome("rate_limited",429);
   if(error?.status&&error.status>=500)return outcome("unavailable",503);
   return outcome("check_email");
  }
  case "resend":{
   const {error}=await temporary.resend({type:"signup",email:input.email});
   return error?.status===429?outcome("rate_limited",429):error?.status&&error.status>=500?outcome("unavailable",503):outcome("check_email");
  }
  case "forgot":{
   const {error}=await temporary.resetPasswordForEmail(input.email);
   return error?.status===429?outcome("rate_limited",429):error?.status&&error.status>=500?outcome("unavailable",503):outcome("check_email");
  }
  case "login":{
   const {error}=await session.signInWithPassword({email:input.email,password:input.password});
   if(error)return errorStatus(error,"invalid_credentials");
   const checked=await session.getUser();
   if(checked.error||!verifiedUser(checked.data.user)){await clearSession(ports);return outcome("invalid_credentials",401)}
   return outcome("signed_in");
  }
  case "verify":{
   const {error}=await session.verifyOtp({email:input.email,token:input.code,type:"email"});
   if(error)return errorStatus(error,"invalid_code");
   const checked=await session.getUser();
   if(checked.error||!verifiedUser(checked.data.user)||checked.data.user.email?.toLowerCase()!==input.email){await clearSession(ports);return outcome("invalid_code",400)}
   return outcome("signed_in");
  }
  case "reset":{
   // Recovery requires a fresh email recovery code. An ordinary login cannot authorize this.
   const verified=await temporary.verifyOtp({email:input.email,token:input.code,type:"recovery"});
   if(verified.error||!verified.data.session)return errorStatus(verified.error,"invalid_code");
   let updated=false;
   try{
    const checked=await temporary.getUser();
    if(checked.error||!verifiedUser(checked.data.user)||checked.data.user.email?.toLowerCase()!==input.email)return outcome("invalid_code",400);
    // Use provider-validated factors, never a client-supplied factor ID or an existing browser session.
    const factors=(checked.data.user.factors??[]).filter(f=>f.status==="verified");
    if(factors.length){
     const factor=factors.find(f=>f.factor_type==="totp");
     if(!factor)return outcome("recovery_mfa_unsupported",403);
     if(!input.mfaCode)return outcome("recovery_mfa_required",403);
     const step=await temporary.mfa.challengeAndVerify({factorId:factor.id,code:input.mfaCode});
     if(step.error)return errorStatus(step.error,"recovery_mfa_invalid");
     const assurance=await temporary.mfa.getAuthenticatorAssuranceLevel();
     if(assurance.error||assurance.data.currentLevel!=="aal2")return outcome("recovery_failed",503);
    }
    const changed=await temporary.updateUser({password:input.password});
    if(changed.error){
     if(changed.error.code==="insufficient_aal")return outcome("recovery_mfa_required",403);
     if(["same_password","weak_password"].includes(changed.error.code??""))return outcome("recovery_password_rejected",400);
     return errorStatus(changed.error,"recovery_failed");
    }
    updated=true;
    // Revoke refresh tokens where possible. Access tokens can remain valid until expiry.
    let revoked=false;
    try{const result=await temporary.signOut({scope:"global"});revoked=!result.error}catch{/* report partial success */}
    ports.clear();
    return outcome(revoked?"password_changed":"password_changed_local");
   }finally{
    // Only the ephemeral recovery session is revoked on failure; other sessions remain untouched.
    if(!updated)await temporary.signOut({scope:"local"}).catch(()=>{});
   }
  }
  case "profile":{
   const checked=await session.getUser();
   if(checked.error||!verifiedUser(checked.data.user))return outcome("not_authenticated",401);
   const {error}=await session.updateUser({data:{full_name:input.name,business_name:input.business}});
   return error?errorStatus(error,"invalid"):outcome("profile_saved");
  }
  case "logout":{
   let revoked=false;
   try{const result=await session.signOut({scope:"local"});revoked=!result.error}catch{/* local clear still required */}
   ports.clear();
   return outcome(revoked?"signed_out":"signed_out_local");
  }
 }
}
const json=(status:AuthResult,http=200)=>Response.json({status},{status:http,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer",...(http===429?{"Retry-After":"60"}:{})}});
async function readJson(request:Request):Promise<unknown>{
 const limit=5000;
 if(Number(request.headers.get("content-length"))>limit||!request.body)throw new Error("size");
 const reader=request.body.getReader(),decoder=new TextDecoder("utf8",{fatal:true});let size=0,text="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error("size")}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}finally{reader.releaseLock()}
}
export async function handleAuth(request:Request,settings:AuthSettings,createPorts:()=>AuthPorts,canRegister=registrationOpen()){
 if(settings.mode!=="live")return json(settings.mode==="demo"?"demo":"configuration",503);
 if(request.headers.get("origin")!==settings.origin||request.headers.get("sec-fetch-site")==="cross-site")return json("forbidden",403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json("invalid",415);
 let body:unknown;try{body=await readJson(request)}catch{return json("invalid",400)}
 const input=authRequestSchema.safeParse(body);if(!input.success)return json("invalid",400);
 if(input.data.operation==="register"&&!canRegister)return json("registration_closed",403);
 let ports:AuthPorts|undefined;
 try{ports=createPorts();const result=await executeAuth(input.data,ports);return json(result.status,result.http)}catch{
  // Fail closed after a partially completed sign-in or verification.
  if(input.data.operation==="login"||input.data.operation==="verify")ports?.clear();
  return json("unavailable",503)
 }
}
