import {cookies} from "next/headers";
import {randomUUID} from "node:crypto";
import {getAuthSettings} from "@/server/auth-settings";
import {qaEnabled,qaBuild,deploymentDiagnostics} from "@/server/qa-settings";
import {browserDataClient} from "@/server/auth-clients";
import {adminGate,adminPorts} from "@/server/admin-intake";
import {ownOrigin,privateHeaders} from "@/server/builder-intake";
import {readStrictJson} from "@/server/strict-json";
import {qaRead} from "@/config/qa";
import {launchAction,makeLaunchReview} from "@/config/launch-review";
import {notificationEmailSettings,sendFounderEmailTest} from "@/server/notification-email";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const reference=randomUUID(),json=(data:unknown,status=200)=>Response.json(data,{status,headers:{...privateHeaders,"X-Request-ID":reference}});
 const fail=(status:string,code:number)=>json({status,reference},code);
 const auth=getAuthSettings();
 if(auth.mode!=="live"||!qaEnabled(auth))return fail("disabled",503);
 if(!ownOrigin(request,auth))return fail("forbidden",403);
 const body=await readStrictJson(request,512);if(!body.ok)return fail("invalid",body.status);
 const a=launchAction.safeParse(body.data);if(!a.success)return fail("invalid",400);
 try{
  const jar=await cookies(),client=browserDataClient(auth,{getAll:()=>jar.getAll(),setAll:values=>values.forEach(({name,value,options})=>jar.set(name,value,{...options,httpOnly:true,secure:auth.secure,sameSite:"lax",path:"/"}))});
  const gate=await adminGate(adminPorts(client));if(gate!=="allowed")return fail(gate==="unavailable"?"unavailable":"forbidden",gate==="unavailable"?503:403);
  const settings=notificationEmailSettings();
  if(a.data.action==="email_test"){
   const status=await sendFounderEmailTest(settings);
   return fail(status,status==="email_accepted"?200:503);
  }
  const b=qaBuild(),r=await client.rpc("sitovela_qa_read",{b});if(r.error)return fail(r.error.code==="42501"?"forbidden":"unavailable",r.error.code==="42501"?403:503);
  const v=qaRead.safeParse(r.data);if(!v.success||v.data.build!==b)return fail("unavailable",503);
  return json(makeLaunchReview(v.data,deploymentDiagnostics(),settings.state));
 }catch{return fail("unavailable",503)}
}
