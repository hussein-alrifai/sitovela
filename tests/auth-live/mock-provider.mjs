// Fictional local-only Auth API for integration tests. Never deployed or used as an identity provider.
import http from "node:http";
import {randomUUID} from "node:crypto";
import {makeTestDatabase,asRole,addTestUser} from "../database/fixture.mjs";
const db=await makeTestDatabase();
const users=new Map(),tokens=new Map(),refresh=new Map(),recovery=new Set();
function response(res,status,body){res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(body===undefined?undefined:JSON.stringify(body))}
const failure=(res,code,message="Test provider rejected the request",status=400)=>response(res,status,{code,msg:message});
function publicUser(record){return {id:record.id,aud:"authenticated",role:"authenticated",email:record.email,created_at:record.created_at,updated_at:record.created_at,email_confirmed_at:record.confirmed?record.created_at:undefined,confirmed_at:record.confirmed?record.created_at:undefined,app_metadata:{provider:"email",providers:["email"]},user_metadata:record.metadata,identities:[]}}
function issue(record){
 const exp=Math.floor(Date.now()/1000)+3600;
 const token=Buffer.from(JSON.stringify({alg:"HS256",typ:"JWT"})).toString("base64url")+"."+Buffer.from(JSON.stringify({sub:record.id,aud:"authenticated",role:"authenticated",exp,email:record.email,session_id:randomUUID()})).toString("base64url")+"."+Buffer.from(randomUUID()).toString("base64url");
 const refreshToken=randomUUID();tokens.set(token,{record,refreshToken});refresh.set(refreshToken,record);
 return {access_token:token,token_type:"bearer",expires_in:3600,expires_at:exp,refresh_token:refreshToken,user:publicUser(record)};
}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1:3111"),path=url.pathname,parts=[];for await(const chunk of req)parts.push(chunk);
 let data={};try{if(parts.length)data=JSON.parse(Buffer.concat(parts).toString())}catch{return failure(res,"invalid_json")}
 const token=req.headers.authorization?.replace(/^Bearer /,""),entry=tokens.get(token);
 if(path==="/health")return response(res,200,{ok:true});
 if(path.startsWith("/rest/v1/")){
  if(!entry)return failure(res,"42501","Test session required",401);
  try{
   const result=await asRole(db,"authenticated",entry.record.id,async tx=>{
    if(path==="/rest/v1/sitovela_workspaces"&&req.method==="GET")return (await tx.query("select id,name,created_at from public.sitovela_workspaces limit 2")).rows;
    if(path==="/rest/v1/sitovela_websites"&&req.method==="GET"){
     const workspace=url.searchParams.get("workspace_id")?.replace(/^eq\./,"");return (await tx.query("select id,workspace_id,name,default_locale,state,created_at from public.sitovela_websites where workspace_id=$1 order by created_at,id limit 4",[workspace])).rows;
    }
    if(path==="/rest/v1/rpc/sitovela_create_workspace"&&req.method==="POST")return (await tx.query("select public.sitovela_create_workspace($1) as id",[data.p_name])).rows[0].id;
    if(path==="/rest/v1/rpc/sitovela_create_website"&&req.method==="POST")return (await tx.query("select public.sitovela_create_website($1,$2,$3,$4) as id",[data.p_workspace_id,data.p_request_id,data.p_name,data.p_locale])).rows[0].id;
    throw Object.assign(new Error("unknown test REST route"),{code:"PGRST202"});
   });return response(res,200,result);
  }catch(error){return response(res,error.code==="42501"?403:400,{code:error.code??"unknown",message:"Test database rejected request",details:null,hint:null})}
 }
 if(path==="/auth/v1/signup"){
  if(users.has(data.email))return failure(res,"user_already_exists");
  const rec={id:randomUUID(),email:data.email,password:data.password,metadata:data.data??{},created_at:new Date().toISOString(),confirmed:false};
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
  }else return failure(res,"otp_expired");
  return response(res,200,issue(rec));
 }
 if(path==="/auth/v1/token"){
  if(url.searchParams.get("grant_type")==="refresh_token"){
   const rec=refresh.get(data.refresh_token);if(!rec)return failure(res,"refresh_token_not_found");refresh.delete(data.refresh_token);return response(res,200,issue(rec));
  }
  const rec=users.get(data.email);if(!rec||rec.password!==data.password||!rec.confirmed)return failure(res,"invalid_credentials");
  return response(res,200,issue(rec));
 }
 if(path==="/auth/v1/user"){
  if(!entry)return failure(res,"bad_jwt","Invalid test session",401);
  if(req.method==="PUT"){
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
