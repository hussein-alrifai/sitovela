import { templates } from "./catalog";
import { solutions, type SolutionId, type TemplateId } from "./public";
export type { TemplateId } from "./public";
export const templateIds=templates;
export const templateFilters=["all","appointments","store","showcase"] as const;
export type TemplateFilter=typeof templateFilters[number];
export type TemplateMode="appointment"|"menu"|"portfolio"|"consultation"|"shop"|"stay"|"project"|"class";
type TemplateDetails={name:string;solution:SolutionId;filter:Exclude<TemplateFilter,"all">;mode:TemplateMode;layout:"split"|"editorial"|"immersive"|"catalog";accent:string;paper:string;ink:string;style:"serif"|"sans";priceCents?:readonly [number,number,number]};
export const templateDetails={
 studio:{name:"Studio",solution:"salons",filter:"appointments",mode:"appointment",layout:"split",accent:"#8a5b38",paper:"#f5f0e8",ink:"#241d18",style:"serif",priceCents:[2500,3500,1800]},
 tavola:{name:"Tavola",solution:"restaurants",filter:"appointments",mode:"menu",layout:"immersive",accent:"#913f29",paper:"#fff5e8",ink:"#382218",style:"serif",priceCents:[900,1600,800]},
 frame:{name:"Frame",solution:"photographers",filter:"showcase",mode:"portfolio",layout:"editorial",accent:"#363a3e",paper:"#f7f7f4",ink:"#191b1d",style:"sans"},
 forma:{name:"Forma",solution:"professionals",filter:"appointments",mode:"consultation",layout:"split",accent:"#354438",paper:"#f3f5ef",ink:"#263a2d",style:"serif"},
 atelier:{name:"Atelier",solution:"retail",filter:"store",mode:"shop",layout:"catalog",accent:"#78523b",paper:"#fbf6ee",ink:"#3b2a1f",style:"serif",priceCents:[2800,1600,4500]},
 terra:{name:"Terra",solution:"hospitality",filter:"showcase",mode:"stay",layout:"immersive",accent:"#2e6267",paper:"#f4f4e9",ink:"#243c39",style:"serif"},
 forge:{name:"Forge",solution:"trades",filter:"showcase",mode:"project",layout:"split",accent:"#934c17",paper:"#f6f1e7",ink:"#222521",style:"sans"},
 pulse:{name:"Pulse",solution:"fitness",filter:"appointments",mode:"class",layout:"editorial",accent:"#d1f24c",paper:"#181d18",ink:"#f4f7ed",style:"sans"}
} as const satisfies Record<TemplateId,TemplateDetails>;
export function isTemplateId(value:unknown):value is TemplateId{return typeof value==="string"&&(templateIds as readonly string[]).includes(value)}
export function isTemplateFilter(value:unknown):value is TemplateFilter{return typeof value==="string"&&(templateFilters as readonly string[]).includes(value)}
export function filterTemplates(filter:TemplateFilter){return templateIds.filter(id=>filter==="all"||templateDetails[id].filter===filter)}
export function templatePlan(id:TemplateId){return solutions[templateDetails[id].solution].plan}
export const templateHref=(id:TemplateId)=>`/templates/${id}`;
export const templatePricingHref=(id:TemplateId)=>`/pricing?template=${id}&plan=${templatePlan(id)}#configure`;
