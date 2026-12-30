import {z} from "zod";
import {plans} from "./catalog";
import {planIds} from "./workspaces";
export const builderTemplates=["studio","tavola","frame","forma","atelier","terra","forge","pulse"] as const;
export type BuilderTemplate=typeof builderTemplates[number];
export const siteLocales=["it","en","fr","de","es"] as const;
export type SiteLocale=typeof siteLocales[number];
export const blockKinds=["hero","gallery","services","prices","testimonials","team","faq","map","hours","contact","products","booking","menu","cta","text"] as const;
export type BlockKind=typeof blockKinds[number];
export const palettes=["light","warm","dark"] as const;
export const fonts=["sans","serif"] as const;
export const radii=["sharp","soft","round"] as const;
export const maxUploadBytes=3_800_000;
export const maxMediaBytes=4_000_000;
export const maxDocumentBytes=780_000;
export const uid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
const txt=(n:number,min=0)=>z.string().min(min).max(n).regex(/^[^\x00-\x1f\x7f]*$/);
const stamp=z.string().refine(v=>Number.isFinite(Date.parse(v)));
export const slugSchema=z.string().min(1).max(60).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const safeHref=z.string().max(500).refine(v=>v===""||/^page:[a-z0-9]+(-[a-z0-9]+)*$/.test(v)||/^https:\/\/[a-zA-Z0-9][a-zA-Z0-9.-]*(:[0-9]{1,5})?(\/[^\s<>"\\]*)?$/.test(v));
export const itemSchema=z.object({title:txt(120,1),body:txt(700),detail:txt(120),note:txt(240),media:uid.nullable(),alt:txt(180)}).strict().refine(v=>!v.media||v.alt.trim().length>0);
export const blockSchema=z.object({id:uid,kind:z.enum(blockKinds),title:txt(140,1),body:txt(2000),media:uid.nullable(),alt:txt(180),action_label:txt(60),action_href:safeHref,items:itemSchema.array().max(12),layout:z.enum(["auto","split","stack"])}).strict().refine(v=>(!v.media||v.alt.trim().length>0)&&Boolean(v.action_label)===Boolean(v.action_href));
export const pageSchema=z.object({id:uid,slug:slugSchema,locale:z.enum(siteLocales),title:txt(100,1),description:txt(160),nav:z.boolean(),blocks:blockSchema.array().min(1).max(18)}).strict().refine(v=>new Set(v.blocks.map(b=>b.id)).size===v.blocks.length);
export const brandSchema=z.object({name:txt(120,1),tagline:txt(180),logo:uid.nullable(),accent:z.string().regex(/^#[0-9a-fA-F]{6}$/),palette:z.enum(palettes),font:z.enum(fonts),radius:z.enum(radii)}).strict();
export const siteDocumentSchema=z.object({schema:z.literal(1),template:z.enum(builderTemplates),default_locale:z.enum(["it","en"]),brand:brandSchema,pages:pageSchema.array().min(1).max(150)}).strict().superRefine((d,ctx)=>{
 const fail=(message:string)=>ctx.addIssue({code:"custom",message});
 const langs=new Set(d.pages.map(p=>p.locale));
 if(new Set(d.pages.map(p=>p.id)).size!==d.pages.length||new Set(d.pages.map(p=>p.locale+":"+p.slug)).size!==d.pages.length)fail("duplicate page");
 if(!langs.has(d.default_locale)||[...langs].some(l=>!d.pages.some(p=>p.locale===l&&p.slug==="home")))fail("missing home");
});
export type SiteDocument=z.infer<typeof siteDocumentSchema>;
export type SitePage=z.infer<typeof pageSchema>;
export type SiteBlock=z.infer<typeof blockSchema>;
export type SiteItem=z.infer<typeof itemSchema>;
export type SiteBrand=z.infer<typeof brandSchema>;
export type PlanId=typeof planIds[number];
export const mediaRowSchema=z.object({id:uid,name:txt(100,1),bytes:z.number().int().positive().max(maxMediaBytes),width:z.number().int().positive().max(2400),height:z.number().int().positive().max(2400),state:z.enum(["pending","ready","deleting"]),created_at:stamp}).strict();
export const versionSchema=z.object({id:uid,draft_revision:z.number().int().positive(),source_version_id:uid.nullable(),created_at:stamp}).strict();
export const publishActions=["publish","rollback","unpublish"] as const;
export const builderSnapshotSchema=z.object({site_id:uid,workspace_id:uid,name:txt(120,1),default_locale:z.enum(["it","en"]),plan:z.enum(planIds),role:z.enum(["owner","business_admin","content_editor"]),can_edit:z.boolean(),can_publish:z.boolean(),document:siteDocumentSchema.nullable(),revision:z.number().int().min(0),updated_at:stamp.nullable(),published_version:uid.nullable(),media:mediaRowSchema.array().max(1000),media_bytes:z.number().int().nonnegative(),versions:versionSchema.array().max(50),events:z.object({action:z.enum(publishActions),version_id:uid.nullable(),source_version:uid.nullable(),created_at:stamp}).strict().array().max(20)}).strict().superRefine((d,ctx)=>{
 if(Boolean(d.document)!==(d.revision>0)||d.document&&d.document.default_locale!==d.default_locale||d.can_publish&&d.role==="content_editor")ctx.addIssue({code:"custom",message:"snapshot mismatch"});
});
export type BuilderSnapshot=z.infer<typeof builderSnapshotSchema>;
export const builderRequestSchema=z.discriminatedUnion("operation",[
 z.object({operation:z.literal("read"),site:uid}).strict(),
 z.object({operation:z.literal("save"),site:uid,expected:z.number().int().min(0).max(2_000_000_000),document:siteDocumentSchema}).strict(),
 z.object({operation:z.literal("publication"),site:uid,action:z.enum(publishActions),expectedRevision:z.number().int().min(0),expectedVersion:uid.nullable(),sourceVersion:uid.nullable(),requestId:uid}).strict(),
 z.object({operation:z.literal("remove_media"),site:uid,media:uid}).strict()
]);
export type BuilderRequest=z.infer<typeof builderRequestSchema>;
export const builderResultSchema=z.discriminatedUnion("status",[
 z.object({status:z.literal("ready"),snapshot:builderSnapshotSchema}).strict(),
 z.object({status:z.literal("saved"),revision:z.number().int().positive()}).strict(),
 z.object({status:z.literal("publication_saved"),version:uid.nullable(),action:z.enum(publishActions)}).strict(),
 z.object({status:z.literal("media_uploaded"),id:uid}).strict(),
 z.object({status:z.literal("media_removed")}).strict(),
 z.object({status:z.enum(["disabled","not_authenticated","forbidden","invalid","conflict","limit","unavailable","media_disabled"])}).strict()
]);
export type BuilderResult=z.infer<typeof builderResultSchema>;
export type BuilderStatus=BuilderResult["status"];
export const templatePresets:Record<BuilderTemplate,{accent:string;palette:SiteBrand["palette"];font:SiteBrand["font"];radius:SiteBrand["radius"];kinds:BlockKind[];layout:SiteBlock["layout"]}>={
 studio:{accent:"#905a3e",palette:"warm",font:"serif",radius:"soft",kinds:["hero","services","prices","team","gallery","hours","booking","contact"],layout:"split"},
 tavola:{accent:"#a3432f",palette:"warm",font:"serif",radius:"sharp",kinds:["hero","menu","gallery","hours","contact","booking"],layout:"stack"},
 frame:{accent:"#32363d",palette:"light",font:"sans",radius:"sharp",kinds:["hero","gallery","services","text","contact"],layout:"stack"},
 forma:{accent:"#446455",palette:"light",font:"serif",radius:"soft",kinds:["hero","services","text","team","faq","contact"],layout:"split"},
 atelier:{accent:"#96684c",palette:"warm",font:"serif",radius:"sharp",kinds:["hero","products","gallery","services","contact"],layout:"split"},
 terra:{accent:"#386c67",palette:"warm",font:"serif",radius:"round",kinds:["hero","gallery","services","map","hours","contact"],layout:"stack"},
 forge:{accent:"#c97c35",palette:"dark",font:"sans",radius:"sharp",kinds:["hero","services","gallery","team","faq","contact"],layout:"split"},
 pulse:{accent:"#b9e445",palette:"dark",font:"sans",radius:"round",kinds:["hero","services","prices","team","booking","contact"],layout:"stack"}
};
const headings:Record<SiteLocale,Record<BlockKind,string>>={
 it:{hero:"Benvenuti",gallery:"Galleria",services:"Servizi",prices:"Prezzi",testimonials:"Testimonianze",team:"Il team",faq:"Domande frequenti",map:"Dove siamo",hours:"Orari",contact:"Contatti",products:"Collezione",booking:"Richiedi disponibilità",menu:"Menu",cta:"Scopri di più",text:"Chi siamo"},
 en:{hero:"Welcome",gallery:"Gallery",services:"Services",prices:"Prices",testimonials:"Testimonials",team:"Our team",faq:"Frequently asked questions",map:"Find us",hours:"Opening hours",contact:"Contact",products:"Collection",booking:"Enquire about availability",menu:"Menu",cta:"Find out more",text:"About us"},
 fr:{hero:"Bienvenue",gallery:"Galerie",services:"Services",prices:"Tarifs",testimonials:"Témoignages",team:"Équipe",faq:"Questions fréquentes",map:"Nous trouver",hours:"Horaires",contact:"Contact",products:"Collection",booking:"Disponibilité",menu:"Menu",cta:"En savoir plus",text:"À propos"},
 de:{hero:"Willkommen",gallery:"Galerie",services:"Leistungen",prices:"Preise",testimonials:"Referenzen",team:"Team",faq:"Häufige Fragen",map:"Anfahrt",hours:"Öffnungszeiten",contact:"Kontakt",products:"Kollektion",booking:"Verfügbarkeit anfragen",menu:"Menü",cta:"Mehr erfahren",text:"Über uns"},
 es:{hero:"Bienvenidos",gallery:"Galería",services:"Servicios",prices:"Precios",testimonials:"Testimonios",team:"Equipo",faq:"Preguntas frecuentes",map:"Dónde estamos",hours:"Horarios",contact:"Contacto",products:"Colección",booking:"Consultar disponibilidad",menu:"Menú",cta:"Más información",text:"Nosotros"}
};
export const defaultPageTitle:Record<SiteLocale,string>={it:"Home",en:"Home",fr:"Accueil",de:"Startseite",es:"Inicio"};
export const contactPageTitle:Record<SiteLocale,string>={it:"Contatti",en:"Contact",fr:"Contact",de:"Kontakt",es:"Contacto"};
export function newBlock(kind:BlockKind,locale:SiteLocale,id=crypto.randomUUID()):SiteBlock{return {id,kind,title:headings[locale][kind],body:"",media:null,alt:"",action_label:"",action_href:"",items:[],layout:"auto"}}
export function newPage(locale:SiteLocale,slug:string,title:string):SitePage{return {id:crypto.randomUUID(),slug,locale,title,description:"",nav:true,blocks:[newBlock("text",locale)]}}
export function starterDocument(template:BuilderTemplate,name:string,locale:"it"|"en"):SiteDocument{
 const p=templatePresets[template],blocks=p.kinds.map(k=>newBlock(k,locale));
 blocks[0]={...blocks[0],title:name,layout:p.layout,action_label:contactPageTitle[locale],action_href:"page:contact"};
 return {schema:1,template,default_locale:locale,brand:{name,tagline:"",logo:null,accent:p.accent,palette:p.palette,font:p.font,radius:p.radius},pages:[{id:crypto.randomUUID(),slug:"home",locale,title:defaultPageTitle[locale],description:"",nav:true,blocks},{id:crypto.randomUUID(),slug:"contact",locale,title:contactPageTitle[locale],description:"",nav:true,blocks:[newBlock("contact",locale)]}]};
}
export const starterStyles=["standard","minimal","showcase","service"] as const;
export type StarterStyle=typeof starterStyles[number];
// Variants reuse the original validated template ID and document schema; never mutate saved sites.
export function styledStarter(template:BuilderTemplate,name:string,locale:"it"|"en",style:StarterStyle="standard"):SiteDocument{
 const doc=starterDocument(template,name,locale);if(style==="standard")return doc;
 const base=doc.pages[0].blocks[0];const kinds:BlockKind[]=style==="minimal"?["hero","text","contact"]:style==="showcase"?["hero","gallery","services","testimonials","contact"]:["hero","services","prices","faq","contact"];
 doc.pages[0].blocks=[{...base,layout:style==="minimal"?"stack":"split"},...kinds.slice(1).map(k=>newBlock(k,locale))];
 if(style==="minimal"){doc.brand.font="sans";doc.brand.radius="sharp"}else if(style==="showcase"){doc.brand.font="serif";doc.brand.radius="round"}
 return doc;
}
export function cloneSection(block:SiteBlock,id=crypto.randomUUID()):SiteBlock{return {...block,id,items:block.items.map(i=>({...i}))}}
export function planFor(plan:PlanId){return plans.find(p=>p.id===plan)!}
export function documentUsage(d:SiteDocument){return {pages:new Set(d.pages.map(p=>p.slug)).size,languages:new Set(d.pages.map(p=>p.locale)).size}}
export function fitsPlan(d:SiteDocument,plan:PlanId){const capacity=planFor(plan),usage=documentUsage(d);return usage.pages<=capacity.pages&&usage.languages<=capacity.siteLanguages}
export function validActionLinks(d:SiteDocument){return d.pages.every(p=>p.blocks.every(b=>!b.action_href.startsWith("page:")||d.pages.some(q=>q.locale===p.locale&&q.slug===b.action_href.slice(5))))}
export function referencedMedia(d:SiteDocument){return new Set([d.brand.logo,...d.pages.flatMap(p=>p.blocks.flatMap(b=>[b.media,...b.items.map(i=>i.media)]))].filter((v):v is string=>Boolean(v)))}
export function siteHref(site:string,locale:SiteLocale,slug:string,address=site,defaultLocale?:SiteLocale){
 return address!==site&&slug==="home"&&locale===defaultLocale?"/s/"+address:"/s/"+address+"/"+locale+"/"+slug;
}
export function imageHref(site:string,id:string,published:boolean){return "/api/site-media/"+site+"/"+id+"?scope="+(published?"public":"draft")}
