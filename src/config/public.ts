import { divisions, plans, type PlanId, templates } from "./catalog";
export type ServiceId = typeof divisions[number];
export type TemplateId = typeof templates[number];
export const serviceIds = divisions;
export const solutionIds = ["salons","restaurants","professionals","photographers","retail","hospitality","trades","fitness"] as const;
export type SolutionId = typeof solutionIds[number];
type Solution = {template:TemplateId; services:readonly ServiceId[]; plan:PlanId; photo:string; concept?:"forma"|"tavola"|"atelier"};
export const solutions:Record<SolutionId,Solution> = {
 salons:{template:"studio",services:["websites","booking","care"],plan:"professional",photo:"salon"},
 restaurants:{template:"tavola",services:["websites","booking","growth"],plan:"professional",photo:"restaurant",concept:"tavola"},
 professionals:{template:"forma",services:["websites","growth","booking"],plan:"professional",photo:"professional",concept:"forma"},
 photographers:{template:"frame",services:["websites","growth","studio"],plan:"essential",photo:"photographer"},
 retail:{template:"atelier",services:["websites","commerce","growth"],plan:"business",photo:"retail",concept:"atelier"},
 hospitality:{template:"terra",services:["websites","growth","care"],plan:"essential",photo:"hospitality"},
 trades:{template:"forge",services:["websites","growth","studio"],plan:"essential",photo:"trades"},
 fitness:{template:"pulse",services:["websites","booking","care"],plan:"professional",photo:"fitness"}
};
export const servicePlans: Record<ServiceId,readonly PlanId[]> = {
 websites:plans.map(p=>p.id), booking:plans.filter(p=>p.booking).map(p=>p.id), commerce:plans.filter(p=>p.commerce).map(p=>p.id),
 growth:plans.map(p=>p.id), care:plans.map(p=>p.id), studio:plans.map(p=>p.id)
};
export function isServiceId(value:string):value is ServiceId { return (serviceIds as readonly string[]).includes(value); }
export function isSolutionId(value:string):value is SolutionId { return (solutionIds as readonly string[]).includes(value); }
export const serviceHref=(id:ServiceId)=>`/services/${id}`;
export const solutionHref=(id:SolutionId)=>`/solutions/${id}`;
export const serviceFeatureIds=["first","second","third","fourth"] as const;
export const solutionFeatureIds=["first","second","third"] as const;
export const journeyIds=["discover","configure","register","prepare","activate","publish","operate"] as const;
