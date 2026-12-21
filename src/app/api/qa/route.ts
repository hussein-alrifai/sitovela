import {cookies} from "next/headers";
import {getAuthSettings} from "@/server/auth-settings";
import {qaEnabled,qaBuild,deploymentDiagnostics} from "@/server/qa-settings";
import {browserDataClient} from "@/server/auth-clients";
import {ownOrigin,privateHeaders,verifyBuilderUser} from "@/server/builder-intake";
import {readStrictJson} from "@/server/strict-json";
import {qaRequest,qaRead} from "@/config/qa";
import {uid} from "@/config/site-builder";
import {randomUUID} from "node:crypto";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(request:Request){
 const reference=randomUUID();
 const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{...privateHeaders,"X-Request-ID":reference}});
 const fail=(status:string,code:number)=>json({status,reference},code);
 const dbError=(code?:string)=>code==="42501"?fail("forbidden",403):code==="40001"||code==="23505"||code==="23514"?fail("conflict",409):code==="22023"?fail("invalid",400):fail("unavailable",503);
 const auth=getAuthSettings();if(auth.mode!=="live"||!qaEnabled(auth))return fail("disabled",503);
 if(!ownOrigin(request,auth))return fail("forbidden",403);
 const body=await readStrictJson(request,6000);if(!body.ok)return fail("invalid",body.status);
 const p=qaRequest.safeParse(body.data);if(!p.success)return fail("invalid",400);
 const a=p.data,b=qaBuild();
 if(a.action==="record"&&(a.build!==b||a.scope==="hosted"&&b==="local-0.60"))return fail("conflict",409);
 try{
  const jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
  if(!await verifyBuilderUser(client))return fail("forbidden",403);
  if(a.action==="read"||a.action==="archive"){
   const target=a.action==="archive"?a.build:b;
   const r=await client.rpc("sitovela_qa_read",{b:target});if(r.error)return dbError(r.error.code);
   const v=qaRead.safeParse(r.data);if(!v.success||v.data.build!==target)return fail("unavailable",503);
   if(a.action==="archive"){
    if(v.data.history.length===0)return fail("invalid",404);
    return json({status:"archive",data:{build:v.data.build,release:v.data.release,latest:v.data.latest,history:v.data.history}});
   }
   return json({status:"ready",data:v.data,diagnostics:deploymentDiagnostics()});
  }
  const r=await client.rpc("sitovela_qa_record",{b,r:a.requestId,c:a.caseId,s:a.scope,o:a.outcome,e:a.evidence,x:a.expected});
  if(r.error)return dbError(r.error.code);
  return uid.safeParse(r.data).success&&r.data===a.requestId?json({status:"saved",id:r.data}):fail("unavailable",503);
 }catch{return fail("unavailable",503)}
}
