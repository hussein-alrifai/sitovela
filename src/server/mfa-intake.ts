import type {SupabaseClient} from "@supabase/supabase-js";
import type {AuthSettings} from "./auth-settings";
import {verifiedUser} from "./auth-intake";
import {readBoundedJson} from "./workspace-intake";
import {mfaRequestSchema,mfaResponseSchema,type MfaResponse} from "../config/mfa";
const json=(data:MfaResponse,http=200)=>Response.json(data,{status:http,headers:{"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer"}});
export async function handleMfa(request:Request,settings:AuthSettings,enabled:boolean,getClient:()=>SupabaseClient){
 if(settings.mode!=="live"||!enabled)return json({status:"disabled"},503);
 if(request.headers.get("origin")!==settings.origin||request.headers.get("sec-fetch-site")==="cross-site")return json({status:"forbidden"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return json({status:"invalid"},415);
 let body:unknown;try{body=await readBoundedJson(request)}catch{return json({status:"invalid"},400)}
 const parsed=mfaRequestSchema.safeParse(body);if(!parsed.success)return json({status:"invalid"},400);
 try{
  const client=getClient(),checked=await client.auth.getUser();if(checked.error||!verifiedUser(checked.data.user))return json({status:"not_authenticated"},401);
  const listed=await client.auth.mfa.listFactors();if(listed.error)return json({status:"unavailable"},503);
  const all=listed.data.all,verified=all.filter(f=>f.status==="verified");
  if(parsed.data.operation==="list"){const r=mfaResponseSchema.safeParse({status:"factors",factors:verified.filter(f=>f.factor_type==="totp").map(f=>({id:f.id})),otherVerified:verified.some(f=>f.factor_type!=="totp")});return r.success?json(r.data):json({status:"unavailable"},503)}
  if(parsed.data.operation==="enroll"){
   // Never replace a verified factor from a password-only session. No verified factor removal endpoint.
   if(verified.length)return json({status:"forbidden"},403);
   for(const f of all.filter(f=>f.status==="unverified"&&f.factor_type==="totp")){const removed=await client.auth.mfa.unenroll({factorId:f.id});if(removed.error)return json({status:"unavailable"},503)}
   const enrolled=await client.auth.mfa.enroll({factorType:"totp",issuer:"SitoConTe",friendlyName:"SitoConTe authenticator"});
   if(enrolled.error||enrolled.data.type!=="totp")return json({status:"unavailable"},503);
   const r=mfaResponseSchema.safeParse({status:"enrolled",factorId:enrolled.data.id,secret:enrolled.data.totp.secret});return r.success?json(r.data):json({status:"unavailable"},503);
  }
  const input=parsed.data;
  if(!all.some(f=>f.id===input.factorId&&f.factor_type==="totp"&&(f.status==="verified"||!verified.length)))return json({status:"forbidden"},403);
  const result=await client.auth.mfa.challengeAndVerify({factorId:input.factorId,code:input.code});if(result.error)return json({status:"invalid"},400);
  // SDK persists stepped-up session through server-only cookies. DB checks actual provider AAL claim independently.
  return json({status:"verified"});
 }catch{return json({status:"unavailable"},503)}
}
