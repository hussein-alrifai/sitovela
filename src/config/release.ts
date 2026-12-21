import {z} from "zod";
import {uid} from "./site-builder";
export const legalRevision="2026-12-21-rc1";
export const analyticsRevision="aggregate-v1";
export const privacyKinds=["access","rectification","erasure","restriction","portability","objection","other"] as const;
export const privacyStates=["submitted","reviewing","action_required","completed","declined","cancelled"] as const;
export const feedbackCategories=["builder","booking","commerce","accessibility","performance","account","other"] as const;
export const feedbackStates=["new","reviewing","resolved","declined"] as const;
export const checkKeys=["legal","privacy","security","accessibility","performance","backup","hosting","payments","pilot","tax"] as const;
const txt=(max:number,min=0)=>z.string().trim().min(min).max(max).regex(/^[^\x00-\x09\x0b\x0c\x0e-\x1f\x7f]*$/);
const userActions={
 acknowledge:z.object({revision:z.literal(legalRevision),locale:z.enum(["it","en"]),accepted:z.literal(true)}).strict(),
 request:z.object({kind:z.enum(privacyKinds),detail:txt(1200),confirm:z.boolean()}).strict().refine(v=>v.kind!=="erasure"||v.confirm),
 cancel_request:z.object({id:uid}).strict(),
 join_pilot:z.object({}).strict(),
 feedback:z.object({category:z.enum(feedbackCategories),severity:z.enum(["minor","normal","blocking"]),title:txt(120,3),detail:txt(2000,1)}).strict()
} satisfies Record<string,z.ZodType>;
const adminActions={
 invite:z.object({email:z.email().max(254).transform(v=>v.toLowerCase()),days:z.number().int().min(1).max(30)}).strict(),
 revoke_invite:z.object({id:uid}).strict(),
 privacy_state:z.object({id:uid,expected:z.enum(privacyStates),next:z.enum(privacyStates),response:txt(1200,3)}).strict(),
 feedback_state:z.object({id:uid,expected:z.enum(feedbackStates),next:z.enum(feedbackStates),response:txt(1200,3)}).strict(),
 check:z.object({key:z.enum(checkKeys),state:z.enum(["pending","recorded","blocked"]),evidence:txt(500)}).strict().refine(v=>v.state==="pending"||v.evidence.length>=3)
} satisfies Record<string,z.ZodType>;
export function parseReleaseWrite(admin:boolean,op:string,value:unknown){const options:Record<string,z.ZodType>=admin?adminActions:userActions;if(!Object.hasOwn(options,op))return null;const p=options[op].safeParse(value);return p.success?p.data:null}
export const releaseUserRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read")}).strict(),z.object({action:z.literal("write"),operation:z.string().max(30),value:z.unknown()}).strict(),z.object({action:z.literal("export")}).strict(),z.object({action:z.literal("site_export"),workspace:uid}).strict()
]);
export const releaseAdminRequest=z.discriminatedUnion("action",[
 z.object({action:z.literal("read")}).strict(),z.object({action:z.literal("write"),operation:z.string().max(30),value:z.unknown()}).strict()
]);
