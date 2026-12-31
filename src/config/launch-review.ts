import {z} from "zod";
import {brand} from "./brand";
import {qaCases,qaSummary,reviewState,qaBuildSchema,diagnosticsSchema,type QaRead,type Diagnostics} from "./qa";
const count=z.number().int().nonnegative();
const summary=z.object({passed:count,failed:count,blocked:count,untested:count}).strict();
export const emailStateSchema=z.enum(["off","incomplete","configured"]);
export type EmailState=z.infer<typeof emailStateSchema>;
export const launchAction=z.object({action:z.enum(["read","email_test"])}).strict();
export const launchResponse=z.object({status:z.literal("ready"),version:z.literal(brand.version),build:qaBuildSchema,caseCount:z.literal(qaCases.length),local:summary,hosted:summary,externalChecks:count,blockingFeedback:count,openPrivacy:count,guardsPassed:z.boolean(),evidenceReady:z.boolean(),diagnostics:diagnosticsSchema,emailState:emailStateSchema,commercialLaunch:z.literal(false)}).strict();
export type LaunchReview=z.infer<typeof launchResponse>;
export function makeLaunchReview(data:QaRead,diagnostics:Diagnostics,emailState:EmailState):LaunchReview{
 if(new Set(data.latest.map(r=>r.scope+":"+r.case_id)).size!==data.latest.length)throw new Error("Duplicate QA results");
 return {status:"ready",version:brand.version,build:data.build,caseCount:qaCases.length,local:qaSummary(data,"local"),hosted:qaSummary(data,"hosted"),externalChecks:data.external_checks,blockingFeedback:data.blocking_feedback,openPrivacy:data.open_privacy,guardsPassed:Object.values(data.guards).every(Boolean),evidenceReady:reviewState(data,diagnostics)==="evidence_ready",diagnostics,emailState,commercialLaunch:false};
}
