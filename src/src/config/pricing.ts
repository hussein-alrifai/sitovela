import { plans, type PlanId } from "./catalog";
import { isTemplateId, type TemplateId } from "./templates";

/** Founder's specification 1.0, section Pricing and plan entitlements.
 * All prices are illustrative EUR integer cents; no billing or entitlement enforcement. */
export const extras = [
 {id:"page",cents:3900,period:"once",limit:29},
 {id:"logo",cents:7900,period:"once",limit:1},
 {id:"migration",cents:9900,period:"once",limit:1},
 {id:"language",cents:5900,period:"once",limit:4},
 {id:"google",cents:7900,period:"once",limit:1},
 {id:"photography",cents:14900,period:"once",limit:1},
 {id:"seo",cents:14900,period:"once",limit:1},
 {id:"redesign",cents:19900,period:"once",limit:1},
 {id:"storage",cents:500,period:"month",limit:10},
 {id:"team",cents:500,period:"month",limit:10},
 {id:"email",cents:2900,period:"once",limit:1},
 {id:"editing",cents:2500,period:"once",limit:10},
 {id:"content",cents:4900,period:"month",limit:1},
 {id:"custom",cents:null,period:"quote",limit:1}
] as const;
export type ExtraId=typeof extras[number]["id"];
export type Extra=typeof extras[number];
export type Billing="monthly"|"annual";
export type Creation="self"|"managed";
export type EstimateConfig={plan:PlanId;billing:Billing;creation:Creation;template?:TemplateId;quantities:Partial<Record<ExtraId,number>>};
export const defaultEstimate:EstimateConfig={plan:"essential",billing:"monthly",creation:"self",quantities:{}};
export function getPlan(id:PlanId){return plans.find(p=>p.id===id)!;}
export function maxQuantity(extra:Extra,planId:PlanId){
 const plan=getPlan(planId);
 // Paid page / language setup is manual labour within the plan's existing allowance,
 // not an implicit purchase of additional pages or published languages.
 if(extra.id==="page")return plan.pages-1;
 if(extra.id==="language")return plan.siteLanguages-1;
 return extra.limit;
}
function boundedQuantity(value:unknown,max:number):number{
 if(typeof value==="string"&&!/^\d{1,5}$/.test(value))return 0;
 const n=typeof value==="string"?Number(value):value;
 return typeof n==="number"&&Number.isSafeInteger(n)&&n>0?Math.min(n,max):0;
}
export function normalizeEstimate(input:EstimateConfig):EstimateConfig {
 const plan=plans.some(p=>p.id===input.plan)?input.plan:defaultEstimate.plan;
 const billing=input.billing==="annual"?"annual":"monthly";
 const creation=input.creation==="managed"?"managed":"self";
 const quantities:EstimateConfig["quantities"]={};
 for(const extra of extras){const n=boundedQuantity(input.quantities[extra.id],maxQuantity(extra,plan));if(n)quantities[extra.id]=n;}
 return {plan,billing,creation,...(isTemplateId(input.template)?{template:input.template}:{}),quantities};
}
export function readEstimate(params:Pick<URLSearchParams,"get">):EstimateConfig {
 const quantities:EstimateConfig["quantities"]={};
 for(const extra of extras)quantities[extra.id]=boundedQuantity(params.get("x-"+extra.id),extra.limit);
 return normalizeEstimate({plan:params.get("plan") as PlanId,billing:params.get("billing") as Billing,creation:params.get("creation") as Creation,template:params.get("template") as TemplateId,quantities});
}
/** Keep unrelated search parameters; store only small, validated catalog IDs and counts. */
export function writeEstimate(params:URLSearchParams,input:EstimateConfig):URLSearchParams{
 const config=normalizeEstimate(input),out=new URLSearchParams(params);
 for(const key of ["plan","billing","creation","template",...extras.map(x=>"x-"+x.id)])out.delete(key);
 if(config.plan!==defaultEstimate.plan)out.set("plan",config.plan);
 if(config.billing!==defaultEstimate.billing)out.set("billing",config.billing);
 if(config.creation!==defaultEstimate.creation)out.set("creation",config.creation);
 if(config.template)out.set("template",config.template);
 for(const extra of extras){const count=config.quantities[extra.id];if(count)out.set("x-"+extra.id,String(count));}
 return out;
}
export function calculateEstimate(input:EstimateConfig){
 const config=normalizeEstimate(input),plan=getPlan(config.plan);
 const lines=extras.flatMap(extra=>{
  const quantity=config.quantities[extra.id]??0;
  return quantity?[{...extra,quantity,totalCents:extra.cents===null?null:extra.cents*quantity}]:[];
 });
 const sum=(period:"once"|"month")=>lines.filter(line=>line.period===period).reduce((total,line)=>total+(line.totalCents??0),0);
 const monthlyExtras=sum("month"),oneTimeExtras=sum("once");
 const setup=config.creation==="managed"?plan.managedSetupCents:0;
 const annualBase=config.billing==="annual"?plan.annualCents:plan.monthlyCents*12;
 const monthlyBase=config.billing==="monthly"?plan.monthlyCents:0;
 const annualCharge=config.billing==="annual"?plan.annualCents:0;
 return {
  config,plan,lines,setup,oneTimeExtras,monthlyExtras,oneTime:setup+oneTimeExtras,
  monthlyCharge:monthlyBase+monthlyExtras,annualCharge,
  firstYear:annualBase+monthlyExtras*12+setup+oneTimeExtras,
  subsequentYear:annualBase+monthlyExtras*12,
  annualSavings:plan.monthlyCents*12-plan.annualCents,
  quoteRequested:lines.some(line=>line.period==="quote"),
  storageMb:plan.storageMb+(config.quantities.storage??0)*5000,
  teamMembers:plan.teamMembers+(config.quantities.team??0)
 };
}
