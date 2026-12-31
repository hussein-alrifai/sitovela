// Fictional local-only Auth API for integration tests. Never deployed or used as an identity provider.
import http from "node:http";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {makeTestDatabase,asRole,addTestUser,accessMigration,adminMigration,builderMigration} from "../database/fixture.mjs";
const db=await makeTestDatabase();await db.exec(await accessMigration());await db.exec(await adminMigration());await db.exec(await builderMigration());await db.exec(await readFile(new URL("../../supabase/migrations/20261221_023_033_business_operations.sql",import.meta.url),"utf8"));await db.exec(await readFile(new URL("../../supabase/migrations/20261221_034_044_commerce_growth.sql",import.meta.url),"utf8"));await db.exec(await readFile(new URL("../../supabase/migrations/20261221_045_052_release_candidate.sql",import.meta.url),"utf8"));
await db.exec(await readFile(new URL("../../supabase/migrations/20261221_053_060_validation.sql",import.meta.url),"utf8"));
await db.exec(await readFile(new URL("../../supabase/migrations/20261230_062_068_sandbox_entitlements.sql",import.meta.url),"utf8"));
await db.exec(await readFile(new URL("../../supabase/migrations/20261231_083_089_enquiries_lifecycle.sql",import.meta.url),"utf8"));
await db.exec(await readFile(new URL("../../supabase/migrations/20261231_102_public_addresses.sql",import.meta.url),"utf8"));
const testLead=randomUUID();await db.query("insert into public.sitovela_lead_requests(request_id,reference,fingerprint,email_key,kind,locale,name,email,message) values ($1,$2,$3,$4,'contact','en','Demo Enquiry','enquiry@example.com','Fictional test lead for administration')",[randomUUID(),testLead,"a".repeat(64),"b".repeat(64)]);
const users=new Map(),tokens=new Map(),refresh=new Map(),recovery=new Set(),objects=new Map();
function response(res,status,body){res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(body===undefined?undefined:JSON.stringify(body))}
const failure=(res,code,message="Test provider rejected the request",status=400)=>response(res,status,{code,msg:message});
function publicUser(record){return {id:record.id,aud:"authenticated",role:"authenticated",email:record.email,created_at:record.created_at,updated_at:record.created_at,email_confirmed_at:record.confirmed?record.created_at:undefined,confirmed_at:record.confirmed?record.created_at:undefined,app_metadata:{provider:"email",providers:["email"]},user_metadata:record.metadata,identities:[],factors:record.factors??[]}}
function issue(record,aal="aal1"){
 const exp=Math.floor(Date.now()/1000)+3600;
 const token=Buffer.from(JSON.stringify({alg:"HS256",typ:"JWT"})).toString("base64url")+"."+Buffer.from(JSON.stringify({sub:record.id,aud:"authenticated",role:"authenticated",aal,exp,email:record.email,session_id:randomUUID()})).toString("base64url")+"."+Buffer.from(randomUUID()).toString("base64url");
 const refreshToken=randomUUID();tokens.set(token,{record,refreshToken,aal});refresh.set(refreshToken,{record,aal});
 return {access_token:token,token_type:"bearer",expires_in:3600,expires_at:exp,refresh_token:refreshToken,user:publicUser(record)};
}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1:3111"),path=url.pathname,parts=[];for await(const chunk of req)parts.push(chunk);
 const bytes=Buffer.concat(parts),token=req.headers.authorization?.replace(/^Bearer /,""),entry=tokens.get(token),isService=token==="sb_secret_fictional_test_only",isAnon=token==="sb_publishable_fictional_test_only";
 if(path.startsWith("/storage/v1/object/")){
  if(!isService)return failure(res,"42501","Storage forbidden",403);
  const objectPath=path.replace(/^\/storage\/v1\/object\/(authenticated\/)?/,"");
  if(req.method==="POST"){if(objects.has(objectPath))return failure(res,"Duplicate","Object exists",409);objects.set(objectPath,bytes);return response(res,200,{Key:objectPath})}
  if(req.method==="GET"){const value=objects.get(objectPath);if(!value)return failure(res,"not_found","Missing object",404);res.writeHead(200,{"Content-Type":"image/webp","Content-Length":value.length});return res.end(value)}
  if(req.method==="DELETE"){try{const body=JSON.parse(bytes.toString());for(const prefix of body.prefixes)objects.delete(objectPath+"/"+prefix);return response(res,200,[])}catch{return failure(res,"invalid_json")}}
  return failure(res,"unsupported_storage");
 }
 let data={};try{if(parts.length)data=JSON.parse(bytes.toString())}catch{return failure(res,"invalid_json")}
 if(path==="/health")return response(res,200,{ok:true});
 if(path.startsWith("/rest/v1/")){
  if(!entry&&!isService&&!isAnon)return failure(res,"42501","Test session required",401);
  try{
   const result=await asRole(db,entry?"authenticated":isService?"service_role":"anon",entry?.record.id??null,async tx=>{
    if(path==="/rest/v1/rpc/sitovela_enquiry_enabled"&&req.method==="POST")return (await tx.query("select public.sitovela_enquiry_enabled($1) as result",[data.s])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_enquiry_read"&&req.method==="POST")return (await tx.query("select public.sitovela_enquiry_read($1) as result",[data.w])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_enquiry_setting"&&req.method==="POST")return (await tx.query("select public.sitovela_enquiry_setting($1,$2,$3) as result",[data.w,data.s,data.onoff])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_enquiry_submit"&&req.method==="POST")return (await tx.query("select public.sitovela_enquiry_submit($1,$2,$3,$4,$5) as result",[data.s,data.r,data.a,data.e,data.m])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_enquiry_resolve"&&req.method==="POST")return (await tx.query("select public.sitovela_enquiry_resolve($1,$2,$3) as result",[data.w,data.i,data.next_state])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_qa_read"&&req.method==="POST")return (await tx.query("select public.sitovela_qa_read($1) as result",[data.b])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_qa_record"&&req.method==="POST")return (await tx.query("select public.sitovela_qa_record($1,$2,$3,$4,$5,$6,$7) as result",[data.b,data.r,data.c,data.s,data.o,data.e,data.x])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_release_self"&&req.method==="POST")return (await tx.query("select public.sitovela_release_self() as result",[])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_release_user_write"&&req.method==="POST")return (await tx.query("select public.sitovela_release_user_write($1,$2) as result",[data.op,JSON.stringify(data.v)])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_release_export"&&req.method==="POST")return (await tx.query("select public.sitovela_release_export() as result",[])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_release_site_export"&&req.method==="POST")return (await tx.query("select public.sitovela_release_site_export($1) as result",[data.w])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_release_admin_read"&&req.method==="POST")return (await tx.query("select public.sitovela_release_admin_read() as result",[])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_release_admin_write"&&req.method==="POST")return (await tx.query("select public.sitovela_release_admin_write($1,$2) as result",[data.op,JSON.stringify(data.v)])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_growth_read"&&req.method==="POST")return (await tx.query("select public.sitovela_growth_read($1,$2) as result",[data.w,data.m])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_growth_write"&&req.method==="POST")return (await tx.query("select public.sitovela_growth_write($1,$2,$3,$4) as result",[data.w,data.m,data.op,JSON.stringify(data.v)])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_growth_public"&&req.method==="POST")return (await tx.query("select public.sitovela_growth_public($1,$2,$3,$4) as result",[data.s,data.k,data.l,data.slug])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_store_quote"&&req.method==="POST")return (await tx.query("select public.sitovela_store_quote($1,$2,$3) as result",[data.s,JSON.stringify(data.items),data.code])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_store_submit"&&req.method==="POST")return (await tx.query("select public.sitovela_store_submit($1,$2,$3,$4,$5,$6,$7) as result",[data.s,data.r,JSON.stringify(data.items),data.code,data.alias,data.fulfillment,data.expected_total])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_growth_view"&&req.method==="POST")return (await tx.query("select public.sitovela_growth_view($1) as result",[data.s])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_support_admin_read"&&req.method==="POST")return (await tx.query("select public.sitovela_support_admin_read() as result",[])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_support_admin_change"&&req.method==="POST")return (await tx.query("select public.sitovela_support_admin_change($1,$2,$3,$4) as result",[data.t,data.expected,data.next_state,data.body])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_create_starter"&&req.method==="POST")return (await tx.query("select public.sitovela_create_starter($1,$2,$3,$4,$5) as result",[data.p_workspace,data.p_request,data.p_name,data.p_locale,JSON.stringify(data.p_document)])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_sandbox_billing_read"&&req.method==="POST")return (await tx.query("select public.sitovela_sandbox_billing_read($1) as result",[data.w])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_sandbox_admin_read"&&req.method==="POST")return (await tx.query("select public.sitovela_sandbox_admin_read() as result")).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_site_alias_set"&&req.method==="POST")return (await tx.query("select public.sitovela_site_alias_set($1,$2) as result",[data.s,data.a])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_site_alias_list"&&req.method==="POST")return (await tx.query("select public.sitovela_site_alias_list($1) as result",[data.w])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_site_alias_read"&&req.method==="POST")return (await tx.query("select public.sitovela_site_alias_read($1) as result",[data.s])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_site_public_address"&&req.method==="POST")return (await tx.query("select public.sitovela_site_public_address($1) as result",[data.a])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_site_alias_resolve"&&req.method==="POST")return (await tx.query("select public.sitovela_site_alias_resolve($1) as result",[data.a])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_operations_read"&&req.method==="POST")return (await tx.query("select public.sitovela_operations_read($1,$2) as result",[data.w,data.m])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_operations_write"&&req.method==="POST")return (await tx.query("select public.sitovela_operations_write($1,$2,$3,$4) as result",[data.w,data.m,data.op,JSON.stringify(data.v)])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_ops_admin_read"&&req.method==="POST")return (await tx.query("select public.sitovela_ops_admin_read() as result")).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_ops_admin_change"&&req.method==="POST")return (await tx.query("select public.sitovela_ops_admin_change($1,$2,$3,$4,$5) as result",[data.m,data.target,data.expected,data.next_state,data.why])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_public_tools"&&req.method==="POST")return (await tx.query("select public.sitovela_public_tools($1) as result",[data.s])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_public_booking_request"&&req.method==="POST")return (await tx.query("select public.sitovela_public_booking_request($1,$2,$3,$4,$5) as result",[data.s,data.slot,data.r,data.n,data.e])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_builder_read"&&req.method==="POST")return (await tx.query("select public.sitovela_builder_read($1) as result",[data.p_site])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_builder_save"&&req.method==="POST")return (await tx.query("select public.sitovela_builder_save($1,$2,$3) as result",[data.p_site,data.p_expected,JSON.stringify(data.p_document)])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_builder_publish"&&req.method==="POST")return (await tx.query("select public.sitovela_builder_publish($1,$2,$3,$4,$5,$6) as result",[data.p_site,data.p_action,data.p_expected_revision,data.p_expected_version,data.p_source_version,data.p_request])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_site_public"&&req.method==="POST")return (await tx.query("select public.sitovela_site_public($1) as result",[data.p_site])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_media_reserve"&&req.method==="POST")return (await tx.query("select public.sitovela_media_reserve($1,$2,$3,$4,$5,$6) as result",[data.p_site,data.p_name,data.p_bytes,data.p_width,data.p_height,data.p_sha])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_media_finalize"&&req.method==="POST")return (await tx.query("select public.sitovela_media_finalize($1,$2,$3) as result",[data.p_id,data.p_sha,data.p_action])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_media_remove"&&req.method==="POST")return (await tx.query("select public.sitovela_media_remove($1,$2) as result",[data.p_site,data.p_media])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_media_resolve"&&req.method==="POST")return (await tx.query("select public.sitovela_media_resolve($1,$2,$3) as result",[data.p_site,data.p_media,data.p_public])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_admin_gate"&&req.method==="POST")return (await tx.query("select public.sitovela_admin_gate() as result")).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_admin_read"&&req.method==="POST")return (await tx.query("select public.sitovela_admin_read($1,$2,$3,$4) as result",[data.p_section,data.p_query,data.p_page,data.p_anchor])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_admin_change_plan"&&req.method==="POST")return (await tx.query("select public.sitovela_admin_change_plan($1,$2,$3,$4) as result",[data.p_workspace_id,data.p_expected,data.p_plan,data.p_reason])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_admin_change_lead"&&req.method==="POST")return (await tx.query("select public.sitovela_admin_change_lead($1,$2,$3,$4) as result",[data.p_reference,data.p_expected,data.p_status,data.p_reason])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_access_snapshot"&&req.method==="POST")return (await tx.query("select public.sitovela_access_snapshot() as result")).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_invite_member"&&req.method==="POST")return (await tx.query("select public.sitovela_invite_member($1,$2,$3,$4) as result",[data.p_workspace_id,data.p_email,data.p_role,data.p_token])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_accept_invitation"&&req.method==="POST")return (await tx.query("select public.sitovela_accept_invitation($1) as result",[data.p_token])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_manage_member"&&req.method==="POST")return (await tx.query("select public.sitovela_manage_member($1,$2,$3) as result",[data.p_workspace_id,data.p_user_id,data.p_role])).rows[0].result;
    if(path==="/rest/v1/rpc/sitovela_revoke_invitation"&&req.method==="POST")return (await tx.query("select public.sitovela_revoke_invitation($1,$2) as result",[data.p_workspace_id,data.p_invitation_id])).rows[0].result;
    if(path==="/rest/v1/sitovela_workspaces"&&req.method==="GET")return (await tx.query("select id,name,created_at from public.sitovela_workspaces limit 2")).rows;
    if(path==="/rest/v1/sitovela_websites"&&req.method==="GET"){
     const workspace=url.searchParams.get("workspace_id")?.replace(/^eq\./,"");return (await tx.query("select id,workspace_id,name,default_locale,state,created_at from public.sitovela_websites where workspace_id=$1 order by created_at,id limit 4",[workspace])).rows;
    }
    if(path==="/rest/v1/rpc/sitovela_create_workspace"&&req.method==="POST")return (await tx.query("select public.sitovela_create_workspace($1) as id",[data.p_name])).rows[0].id;
    if(path==="/rest/v1/rpc/sitovela_create_website"&&req.method==="POST")return (await tx.query("select public.sitovela_create_website($1,$2,$3,$4) as id",[data.p_workspace_id,data.p_request_id,data.p_name,data.p_locale])).rows[0].id;
    throw Object.assign(new Error("unknown test REST route"),{code:"PGRST202"});
   },entry?.aal??"aal1");
   // Fixture-only plan assignment; no corresponding production API or customer mutation.
   if(path==="/rest/v1/rpc/sitovela_create_workspace"&&entry?.record.email==="team-owner@example.com")await db.query("update public.sitovela_workspaces set plan_id='professional' where id=$1",[result]);
   if(path==="/rest/v1/rpc/sitovela_create_workspace"&&["builder-owner@example.com","operations-owner@example.com","growth-http-owner@example.com"].includes(entry?.record.email))await db.query("update public.sitovela_workspaces set plan_id='business' where id=$1",[result]);
   return response(res,200,result);
  }catch(error){return response(res,error.code==="42501"?403:400,{code:error.code??"unknown",message:"Test database rejected request",details:null,hint:null})}
 }
 if(path==="/auth/v1/signup"){
  if(users.has(data.email))return failure(res,"user_already_exists");
  const rec={id:randomUUID(),email:data.email,password:data.password,metadata:data.data??{},created_at:new Date().toISOString(),confirmed:false,factors:[],challenges:new Map()};
  await addTestUser(db,rec.id,rec.email);users.set(data.email,rec);return response(res,200,publicUser(rec));
 }
 if(path==="/auth/v1/resend")return response(res,200,{});
 if(path==="/auth/v1/recover"){if(users.has(data.email))recovery.add(data.email);return response(res,200,{})}
 if(path==="/auth/v1/verify"){
  const rec=users.get(data.email);
  if(!rec)return failure(res,"otp_expired");
  if(data.type==="recovery"){
   if(data.token!=="654321"||!recovery.delete(data.email))return failure(res,"otp_expired");
  }else if(data.type==="email"||data.type==="signup"){
   if(data.token!=="123456"||rec.confirmed)return failure(res,"otp_expired");rec.confirmed=true;await db.query("update auth.users set email_confirmed_at=now() where id=$1",[rec.id]);
   // Fixture-only role provision. Production bootstrap is manual in SQL Editor.
   if(["console-founder@example.com","launch-founder@example.com"].includes(rec.email))await db.query("insert into sitovela_private.platform_roles(user_id,role) values($1,'super_admin')",[rec.id]);
  }else return failure(res,"otp_expired");
  return response(res,200,issue(rec));
 }
 if(path==="/auth/v1/token"){
  if(url.searchParams.get("grant_type")==="refresh_token"){
   const rec=refresh.get(data.refresh_token);if(!rec)return failure(res,"refresh_token_not_found");refresh.delete(data.refresh_token);return response(res,200,issue(rec.record,rec.aal));
  }
  const rec=users.get(data.email);if(!rec||rec.password!==data.password||!rec.confirmed)return failure(res,"invalid_credentials");
  return response(res,200,issue(rec));
 }
 if(path.startsWith("/auth/v1/factors")){
  if(!entry)return failure(res,"bad_jwt","Test session invalid",401);const rec=entry.record;
  if(path==="/auth/v1/factors"&&req.method==="POST"){
   if(rec.factors.some(f=>f.status==="verified"))return failure(res,"factor_exists");
   const factor={id:randomUUID(),factor_type:"totp",status:"unverified",friendly_name:"Test authenticator",created_at:new Date().toISOString(),updated_at:new Date().toISOString()};rec.factors.push(factor);return response(res,200,{id:factor.id,type:"totp",totp:{secret:"JBSWY3DPEHPK3PXP",uri:"otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP",qr_code:""}});
  }
  const [,id,action]=path.match(/^\/auth\/v1\/factors\/([^/]+)(?:\/([^/]+))?$/)??[];const factor=rec.factors.find(f=>f.id===id);
  if(!factor)return failure(res,"factor_not_found");
  if(req.method==="DELETE"&&factor.status==="unverified"){rec.factors=rec.factors.filter(f=>f.id!==id);return response(res,200,{id})}
  if(action==="challenge"){const challenge=randomUUID();rec.challenges.set(challenge,id);return response(res,200,{id:challenge,type:"totp",expires_at:Math.floor(Date.now()/1000)+120})}
  if(action==="verify"){
   if(rec.challenges.get(data.challenge_id)!==id||!rec.challenges.delete(data.challenge_id)||data.code!=="246810")return failure(res,"mfa_verification_failed");factor.status="verified";return response(res,200,issue(rec,"aal2"));
  }return failure(res,"invalid_mfa");
 }
 if(path==="/auth/v1/user"){
  if(!entry)return failure(res,"bad_jwt","Invalid test session",401);
  if(req.method==="PUT"){
   if(data.password&&entry.record.factors.some(f=>f.status==="verified")&&entry.aal!=="aal2")return failure(res,"insufficient_aal","AAL2 session is required to update email or password when MFA is enabled.",401);
   if(data.password)entry.record.password=data.password;
   if(data.data)entry.record.metadata={...entry.record.metadata,...data.data};
  }
  return response(res,200,publicUser(entry.record));
 }
 if(path==="/auth/v1/logout"){
  if(!entry)return failure(res,"session_not_found","Invalid test session",401);
  if(url.searchParams.get("scope")==="global"){for(const [key,value] of tokens)if(value.record===entry.record){tokens.delete(key);refresh.delete(value.refreshToken)}}
  else {tokens.delete(token);refresh.delete(entry.refreshToken)}
  return response(res,204);
 }
 return failure(res,"not_found","Unknown test endpoint",404);
}).listen(3111,"127.0.0.1");
