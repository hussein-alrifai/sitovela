import {z} from "zod";
import cases from "./qa-cases.json";
import {uid} from "./site-builder";
export const qaVersion="0.60";
export const qaCases=Object.freeze(cases);
export const qaGroups=["deployment","public","auth","tenants","builder","operations","commerce","providers","privacy","review"] as const;
export const qaScopes=["local","hosted"] as const;
export const qaOutcomes=["pass","fail","blocked"] as const;
export type QaScope=typeof qaScopes[number];
export type QaOutcome=typeof qaOutcomes[number];
const caseIds=new Set(qaCases.map(c=>c.id));
export const qaBuildSchema=z.string().regex(/^(?:[a-f0-9]{64}|local-0\.60)$/);
export const qaRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read")}).strict(),
 z.object({action:z.literal("archive"),build:qaBuildSchema}).strict(),
 z.object({action:z.literal("record"),build:qaBuildSchema,caseId:z.string().refine(v=>caseIds.has(v)),scope:z.enum(qaScopes),outcome:z.enum(qaOutcomes),evidence:z.string().trim().min(5).max(800).regex(/^[^\x00-\x09\x0b\x0c\x0e-\x1f\x7f]*$/),requestId:uid,expected:uid.nullable()}).strict()
]);
export type QaRecordRequest=Extract<z.infer<typeof qaRequest>,{action:"record"}>;
export const qaAttempt=z.object({id:uid,case_id:z.string().refine(v=>caseIds.has(v)),scope:z.enum(qaScopes),outcome:z.enum(qaOutcomes),evidence:z.string().max(800),created_at:z.string(),reviewer:uid}).strict();
export const qaRead=z.object({
 build:qaBuildSchema,release:z.literal(qaVersion),case_count:z.literal(qaCases.length),
 latest:z.array(qaAttempt).max(2*qaCases.length),history:z.array(qaAttempt).max(60),
 builds:z.array(z.object({build:qaBuildSchema,attempts:z.number().int().positive(),latest_at:z.string()}).strict()).max(20),
 external_checks:z.number().int().min(0).max(10),blocking_feedback:z.number().int().nonnegative(),
 open_privacy:z.number().int().nonnegative(),guards:z.object({catalogue:z.boolean(),tables_locked:z.boolean(),qa_rpcs_scoped:z.boolean(),prior_guards:z.boolean()}).strict()
}).strict();
export type QaRead=z.infer<typeof qaRead>;
export type QaAttempt=z.infer<typeof qaAttempt>;
export const diagnosticsSchema=z.array(z.object({id:z.string(),state:z.enum(["configured","off","incomplete","paused","unknown"])}).strict()).max(24);
export type Diagnostics=z.infer<typeof diagnosticsSchema>;
export const qaResponse=z.object({status:z.literal("ready"),data:qaRead,diagnostics:diagnosticsSchema}).strict();
export function qaSummary(read:QaRead,scope:QaScope){
 const latest=read.latest.filter(r=>r.scope===scope);
 const passed=latest.filter(r=>r.outcome==="pass").length,failed=latest.filter(r=>r.outcome==="fail").length,blocked=latest.filter(r=>r.outcome==="blocked").length;
 return {passed,failed,blocked,untested:qaCases.length-passed-failed-blocked};
}
export function reviewState(read:QaRead,diagnostics:Diagnostics){
 const h=qaSummary(read,"hosted"),problems=diagnostics.some(d=>d.state==="incomplete");
 const unique=new Set(read.latest.map(r=>r.scope+":"+r.case_id)).size===read.latest.length;
 return unique&&!read.open_privacy&&h.passed===qaCases.length&&read.external_checks===10&&!read.blocking_feedback&&!problems&&Object.values(read.guards).every(Boolean)&&read.build!=="local-0.60"?"evidence_ready":"not_ready";
}
