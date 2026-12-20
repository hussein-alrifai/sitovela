import {z} from "zod";
import {readEstimate,writeEstimate,calculateEstimate,type EstimateConfig} from "./pricing";
export const leadKinds=["contact","demo","quote"] as const;
export type LeadKind=typeof leadKinds[number];
export const leadKindSchema=z.enum(leadKinds);
export const leadContextSchema=z.string().max(512);
export function leadContext(params:URLSearchParams):EstimateConfig|undefined{
 return params.get("estimate")==="1"?readEstimate(params):undefined;
}
export function leadEstimateQuery(config:EstimateConfig):string{
 const safe=writeEstimate(new URLSearchParams(),config);safe.set("estimate","1");return safe.toString();
}
export function leadHref(kind:LeadKind,config?:EstimateConfig){
 const params=new URLSearchParams(config?leadEstimateQuery(config):undefined);params.set("kind",kind);
 return "/contact?"+params.toString()+"#enquiry";
}
const noControls=(s:string)=>!/[\u0000-\u001f\u007f]/u.test(s);
const field=(max:number)=>z.string().trim().min(1).max(max).refine(noControls);
export const leadSchema=z.object({
 requestId:z.uuid(),
 locale:z.enum(["it","en"]),
 kind:leadKindSchema,
 name:field(100),
 email:z.email().trim().max(254).transform(v=>v.toLowerCase()),
 business:z.string().trim().max(120).refine(noControls),
 phone:z.string().trim().max(35).regex(/^[+0-9().\s-]*$/).refine(noControls),
 message:z.string().trim().min(10).max(2000).refine(s=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(s)),
 context:leadContextSchema,
 acknowledged:z.literal(true),
 website:z.string().max(300)
}).strict();
export type LeadInput=z.infer<typeof leadSchema>;
export function leadSnapshot(input:LeadInput){
 const config=leadContext(new URLSearchParams(input.context));
 if(!config)return null;
 const estimate=calculateEstimate(config);
 return {
  config:estimate.config, firstYearCents:estimate.firstYear, subsequentYearCents:estimate.subsequentYear,
  monthlyCents:estimate.monthlyCharge, annualCents:estimate.annualCharge, oneTimeCents:estimate.oneTime,
  quoteRequested:estimate.quoteRequested, currency:"EUR", catalogVersion:"0.08"
 };
}
