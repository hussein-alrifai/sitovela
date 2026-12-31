import {cloneSection, newBlock, fitsPlan, siteDocumentSchema, slugSchema, type SiteDocument,type SitePage,type PlanId,type SiteBlock} from "./site-builder";
export function move<T>(items:readonly T[],index:number,offset:number):T[]{
 const next=[...items],target=index+offset;if(index<0||index>=next.length||target<0||target>=next.length)return next;
 [next[index],next[target]]=[next[target],next[index]];return next;
}
export function duplicatePage(doc:SiteDocument,page:SitePage,plan:PlanId,slug:string,title:string,id=()=>crypto.randomUUID()):SiteDocument|null{
 if(!slugSchema.safeParse(slug).success||doc.pages.some(p=>p.locale===page.locale&&p.slug===slug))return null;
 const copy={...page,id:id(),slug,title:title.trim(),blocks:page.blocks.map(b=>cloneSection(b,id()))};
 const next={...doc,pages:[...doc.pages,copy]};return fitsPlan(next,plan)&&siteDocumentSchema.safeParse(next).success?next:null;
}
export const layoutPresets=["image-first","text-focused","balanced"] as const;
export type LayoutPreset=typeof layoutPresets[number];
// These presets reuse validated layouts; never replace content or media.
export function sectionLayout(block:SiteBlock,preset:LayoutPreset):SiteBlock{return {...block,layout:preset==="text-focused"?"stack":preset==="balanced"?"auto":"split"}}
export const historyLimit=12;
export function remember<T>(history:T[],value:T){return [...history,value].slice(-historyLimit)}

export const sectionGroups={service:["services","prices"],showcase:["products","gallery"],conversion:["faq","cta"]} as const;
export type SectionGroup=keyof typeof sectionGroups;
export function addSectionGroup(page:SitePage,group:SectionGroup):SiteBlock[]|null{const kinds=sectionGroups[group];return page.blocks.length+kinds.length>18?null:[...page.blocks,...kinds.map(k=>newBlock(k,page.locale))]}
