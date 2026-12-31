import {createHash} from "node:crypto";
import {z} from "zod";
type Settings={state:"off"|"incomplete"}|{state:"configured";key:string;from:string;to:string};
export function notificationEmailSettings(env:Record<string,string|undefined>=process.env):Settings{
 const mode=env.NOTIFICATION_EMAIL_MODE;
 if(!mode||mode==="off")return {state:"off"};
 const key=env.RESEND_API_KEY??"",from=env.NOTIFICATION_EMAIL_FROM??"",to=env.NOTIFICATION_EMAIL_TO??"";
 const email=z.email().max(254);
 if(mode!=="test"||!/^re_[A-Za-z0-9_-]+$/.test(key)||!email.safeParse(from).success||!email.safeParse(to).success)return {state:"incomplete"};
 return {state:"configured",key,from,to};
}
export async function sendFounderEmailTest(settings:Settings,fetcher:typeof fetch=fetch,now=new Date()):Promise<"email_accepted"|"email_unavailable"|"email_disabled">{
 if(settings.state!=="configured")return "email_disabled";
 const hash=createHash("sha256").update(settings.from+"|"+settings.to+"|"+now.toISOString().slice(0,10)).digest("hex");
 try{
 const response=await fetcher("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+settings.key,"Content-Type":"application/json","Idempotency-Key":"sitovela-founder-test-"+hash},body:JSON.stringify({from:settings.from,to:[settings.to],subject:"SitoConTe — delivery test / test consegna",text:"SitoConTe founder-initiated test. This is not a customer notification. / Test avviato dal fondatore. Non è una notifica al cliente."}),signal:AbortSignal.timeout(10000),redirect:"error",cache:"no-store"});
 return response.ok?"email_accepted":"email_unavailable";
 }catch{return "email_unavailable"}
}
