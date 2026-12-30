import {describe,it,expect,vi} from "vitest";
import {authRequestSchema,authCookiePrefix} from "../src/config/auth";
import {getAuthSettings,isPublicAuthKey,type LiveAuth} from "../src/server/auth-settings";
import {executeAuth,handleAuth,type AuthPorts} from "../src/server/auth-intake";
import type {User} from "@supabase/supabase-js";
const origin="https://sitovela.example";
const env={AUTH_MODE:"live",AUTH_ALLOWED_ORIGIN:origin,SUPABASE_URL:"https://example.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_example_key",AUTH_PRIVACY_URL:origin+"/privacy",AUTH_EMAIL_CONFIRMATION_READY:"true"};
const live=getAuthSettings(env) as LiveAuth;
const email="example@example.com",pass="a-long-unique-password";
const user={id:"example-id",email,email_confirmed_at:"2026-12-20T12:00:00Z"} as User;
const fake=(result:unknown)=>vi.fn().mockResolvedValue(result);
function ports(){
 const session={getUser:fake({data:{user},error:null}),signInWithPassword:fake({data:{user},error:null}),verifyOtp:fake({data:{user},error:null}),updateUser:fake({data:{user},error:null}),signOut:fake({error:null})};
 const temporary={...session,mfa:{challengeAndVerify:fake({data:{},error:null}),getAuthenticatorAssuranceLevel:fake({data:{currentLevel:"aal2",nextLevel:"aal2"},error:null})},getUser:fake({data:{user},error:null}),updateUser:fake({data:{user},error:null}),signOut:fake({error:null}),signUp:fake({data:{user,session:null},error:null}),resend:fake({error:null}),resetPasswordForEmail:fake({error:null}),verifyOtp:fake({data:{user,session:{access_token:"test"}},error:null})};
 return {session,temporary,clear:vi.fn()};
}
const req=(data:unknown,from=origin,type="application/json")=>new Request(origin+"/api/auth",{method:"POST",headers:{origin:from,"content-type":type},body:JSON.stringify(data)});
describe("auth configuration and validation",()=>{
 it("defaults to preview, fails closed on incomplete or wrong keys, and allows explicit public-key configuration",()=>{
  expect(getAuthSettings({})).toEqual({mode:"demo"});expect(getAuthSettings({...env,AUTH_EMAIL_CONFIRMATION_READY:"false"})).toEqual({mode:"disabled"});
  expect(getAuthSettings({...env,SUPABASE_PUBLISHABLE_KEY:"sb_secret_wrong"})).toEqual({mode:"disabled"});
  const role=(role:string)=>"a."+Buffer.from(JSON.stringify({role})).toString("base64url")+".signature";
  expect(isPublicAuthKey(role("service_role"))).toBe(false);expect(isPublicAuthKey(role("anon"))).toBe(true);
  expect(live).toMatchObject({mode:"live",secure:true,origin});
 });
 it("allows explicit localhost test mode only outside Vercel",()=>{
  const local={...env,AUTH_ALLOWED_ORIGIN:"http://127.0.0.1:3110",SUPABASE_URL:"http://127.0.0.1:3111",AUTH_PRIVACY_URL:"http://127.0.0.1:3110/about"};
  expect(getAuthSettings(local)).toMatchObject({mode:"live",secure:false});expect(getAuthSettings({...local,VERCEL:"1"})).toEqual({mode:"disabled"});
 });
 it("validates strict payloads, six-digit codes, matching password and UTF-8 byte limit",()=>{
  const signup={operation:"register",locale:"en",email:"TEST@example.com ",name:"Sample",business:"Test business",password:pass,confirmation:pass,acknowledged:true};
  expect(authRequestSchema.parse(signup)).toMatchObject({email:"test@example.com"});
  for(const item of [{...signup,role:"admin"},{...signup,confirmation:"different-long-password"},{...signup,password:"short"},{...signup,password:"😀".repeat(20),confirmation:"😀".repeat(20)},{...signup,acknowledged:false},{operation:"verify",locale:"en",email,code:"12345"}])expect(authRequestSchema.safeParse(item).success).toBe(false);
  expect(authCookiePrefix("sitovela-auth-v1.0")).toBe(true);expect(authCookiePrefix("sitovela-locale")).toBe(false);
 });
});
describe("server authentication workflow",()=>{
 it("rejects demo, foreign origin, malformed and oversized inputs before contacting the provider",async()=>{
  const create=vi.fn(()=>ports() as unknown as AuthPorts),login={operation:"login",locale:"en",email,password:pass};
  expect((await handleAuth(req(login),{mode:"demo"},create)).status).toBe(503);
  expect((await handleAuth(req(login,"https://other.example"),live,create)).status).toBe(403);
  expect((await handleAuth(req(login,origin,"text/plain"),live,create)).status).toBe(415);
  expect((await handleAuth(req({...login,role:"admin"}),live,create)).status).toBe(400);
  expect((await handleAuth(req({...login,password:"x".repeat(8000)}),live,create)).status).toBe(400);expect(create).not.toHaveBeenCalled();
 });
 it("registers without app session and uses a generic result for an existing address",async()=>{
  const p=ports(),payload=authRequestSchema.parse({operation:"register",locale:"en",email,password:pass,confirmation:pass,name:"Sample",business:"Sample business",acknowledged:true});
  expect(await executeAuth(payload,p as unknown as AuthPorts)).toEqual({status:"check_email",http:200});
  expect(p.temporary.signUp).toHaveBeenCalledWith({email,password:pass,options:{data:{full_name:"Sample",business_name:"Sample business"}}});
  expect(p.session.signInWithPassword).not.toHaveBeenCalled();
  p.temporary.signUp.mockResolvedValueOnce({data:{user:null,session:null},error:{status:422,code:"user_already_exists"}});
  expect(await executeAuth(payload,p as unknown as AuthPorts)).toEqual({status:"check_email",http:200});
  p.temporary.signUp.mockResolvedValueOnce({data:{user,session:{access_token:"test"}},error:null});
  expect(await executeAuth(payload,p as unknown as AuthPorts)).toEqual({status:"configuration",http:503});
 });
 it("pauses signup at the server without contacting provider; existing login stays available",async()=>{
  const p=ports(),create=vi.fn(()=>p as unknown as AuthPorts),signup={operation:"register",locale:"en",email,password:pass,confirmation:pass,name:"Sample",business:"Test",acknowledged:true};
  const r=await handleAuth(req(signup),live,create,false);expect(r.status).toBe(403);expect(await r.json()).toEqual({status:"registration_closed"});expect(create).not.toHaveBeenCalled();
  const signIn=await handleAuth(req({operation:"login",locale:"en",email,password:pass}),live,create,false);expect(signIn.status).toBe(200);expect(await signIn.json()).toEqual({status:"signed_in"});
 });
 it("reports provider throttling generically for signup, resend and recovery",async()=>{
  const p=ports(),payload=authRequestSchema.parse({operation:"register",locale:"en",email,password:pass,confirmation:pass,name:"Sample",business:"Test",acknowledged:true});
  p.temporary.signUp.mockResolvedValueOnce({data:{session:null},error:{status:429}});
  expect(await executeAuth(payload,p as unknown as AuthPorts)).toEqual({status:"rate_limited",http:429});
  p.temporary.resend.mockResolvedValueOnce({error:{status:429}});
  expect(await executeAuth(authRequestSchema.parse({operation:"resend",locale:"en",email}),p as unknown as AuthPorts)).toEqual({status:"rate_limited",http:429});
  p.temporary.resetPasswordForEmail.mockResolvedValueOnce({error:{status:429}});
  expect(await executeAuth(authRequestSchema.parse({operation:"forgot",locale:"en",email}),p as unknown as AuthPorts)).toEqual({status:"rate_limited",http:429});
 });
 it("requires a provider-verified email on login and verify; clears invalid sessions",async()=>{
  const p=ports(),payload=authRequestSchema.parse({operation:"login",locale:"en",email,password:pass});
  expect((await executeAuth(payload,p as unknown as AuthPorts)).status).toBe("signed_in");
  p.session.getUser.mockResolvedValueOnce({data:{user:{...user,email_confirmed_at:null}},error:null});
  expect((await executeAuth(payload,p as unknown as AuthPorts)).status).toBe("invalid_credentials");expect(p.clear).toHaveBeenCalled();
  const code=authRequestSchema.parse({operation:"verify",locale:"en",email,code:"123456"});
  expect((await executeAuth(code,p as unknown as AuthPorts)).status).toBe("signed_in");expect(p.session.verifyOtp).toHaveBeenCalledWith({email,token:"123456",type:"email"});
 });
 it("requires fresh provider recovery code, uses ephemeral client and attempts global revocation",async()=>{
  const p=ports(),payload=authRequestSchema.parse({operation:"reset",locale:"en",email,code:"654321",password:pass,confirmation:pass});
  p.temporary.verifyOtp.mockResolvedValueOnce({data:{session:null},error:{status:400}});
  expect((await executeAuth(payload,p as unknown as AuthPorts)).status).toBe("invalid_code");expect(p.temporary.updateUser).not.toHaveBeenCalled();
  expect((await executeAuth(payload,p as unknown as AuthPorts)).status).toBe("password_changed");
  expect(p.temporary.verifyOtp).toHaveBeenCalledWith({email,token:"654321",type:"recovery"});expect(p.temporary.updateUser).toHaveBeenCalledWith({password:pass});expect(p.session.updateUser).not.toHaveBeenCalled();expect(p.clear).toHaveBeenCalled();
 });
 it("requires provider-verified TOTP before updating an MFA account and cleans up failed recovery",async()=>{
  const p=ports(),factor={id:"verified-totp",factor_type:"totp",status:"verified"};
  p.temporary.getUser.mockResolvedValue({data:{user:{...user,factors:[factor]}},error:null});
  const reset={operation:"reset",locale:"en",email,code:"654321",password:pass,confirmation:pass};
  const run=(extra:object={})=>executeAuth(authRequestSchema.parse({...reset,...extra}),p as unknown as AuthPorts);
  expect(await run()).toEqual({status:"recovery_mfa_required",http:403});
  expect(p.temporary.updateUser).not.toHaveBeenCalled();expect(p.temporary.mfa.challengeAndVerify).not.toHaveBeenCalled();
  expect(p.temporary.signOut).toHaveBeenLastCalledWith({scope:"local"});expect(p.clear).not.toHaveBeenCalled();
  p.temporary.mfa.challengeAndVerify.mockResolvedValueOnce({data:null,error:{status:400,code:"mfa_verification_failed"}});
  expect((await run({mfaCode:"111111"})).status).toBe("recovery_mfa_invalid");expect(p.temporary.updateUser).not.toHaveBeenCalled();
  p.temporary.mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({data:{currentLevel:"aal1"},error:null});
  expect((await run({mfaCode:"246810"})).status).toBe("recovery_failed");expect(p.temporary.updateUser).not.toHaveBeenCalled();
  expect((await run({mfaCode:"246810"})).status).toBe("password_changed");
  expect(p.temporary.mfa.challengeAndVerify).toHaveBeenLastCalledWith({factorId:"verified-totp",code:"246810"});
  expect(p.temporary.mfa.getAuthenticatorAssuranceLevel).toHaveBeenCalled();expect(p.temporary.updateUser).toHaveBeenCalledTimes(1);
  expect(p.temporary.signOut).toHaveBeenLastCalledWith({scope:"global"});expect(p.clear).toHaveBeenCalledTimes(1);
 });
 it("distinguishes provider AAL rejection from an expired email code and blocks unsupported factors",async()=>{
  const p=ports(),reset=authRequestSchema.parse({operation:"reset",locale:"en",email,code:"654321",password:pass,confirmation:pass});
  p.temporary.updateUser.mockResolvedValueOnce({error:{status:401,code:"insufficient_aal"}});
  expect((await executeAuth(reset,p as unknown as AuthPorts)).status).toBe("recovery_mfa_required");
  p.temporary.updateUser.mockResolvedValueOnce({error:{status:422,code:"same_password"}});
  expect((await executeAuth(reset,p as unknown as AuthPorts)).status).toBe("recovery_password_rejected");
  p.temporary.getUser.mockResolvedValueOnce({data:{user:{...user,factors:[{id:"phone",factor_type:"phone",status:"verified"}]}},error:null});
  expect((await executeAuth(reset,p as unknown as AuthPorts)).status).toBe("recovery_mfa_unsupported");
  expect(p.temporary.updateUser).toHaveBeenCalledTimes(2);
 });
 it("rejects anonymous profile mutations and does not claim remote revocation on failure",async()=>{
  const p=ports();p.session.getUser.mockResolvedValueOnce({data:{user:null},error:null});
  const profile=authRequestSchema.parse({operation:"profile",locale:"en",name:"Test",business:"Example"});
  expect((await executeAuth(profile,p as unknown as AuthPorts)).status).toBe("not_authenticated");expect(p.session.updateUser).not.toHaveBeenCalled();
  expect((await executeAuth(profile,p as unknown as AuthPorts)).status).toBe("profile_saved");
  p.session.signOut.mockResolvedValueOnce({error:{status:500}});
  expect((await executeAuth(authRequestSchema.parse({operation:"logout",locale:"en"}),p as unknown as AuthPorts)).status).toBe("signed_out_local");expect(p.clear).toHaveBeenCalled();
 });
});
