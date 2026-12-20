import { getTranslations } from "next-intl/server";
import { ArrowRight, ArrowUpRight, Check, ChevronRight, LayoutTemplate, ShieldCheck, Globe, Plus, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, buttonClass } from "@/components/ui";
import { SiteFooter } from "./site-footer";
import { serviceIcons,solutionIcons } from "./public-icons";
import { serviceIds,solutionIds,solutions,serviceHref,solutionHref,servicePlans,serviceFeatureIds,solutionFeatureIds,journeyIds,type ServiceId,type SolutionId } from "@/config/public";
import { plans,formatEuro } from "@/config/catalog";
import { brand } from "@/config/brand";
import type { Locale } from "@/i18n/routing";

type Crumb={label:string;href?:string};
export function Breadcrumbs({items,label}:{items:Crumb[];label:string}){
  return <nav className="public-breadcrumb shell" aria-label={label}><ol>{items.map((item,i)=><li key={i}>{i>0&&<ChevronRight size={13} aria-hidden="true"/>}{item.href?<Link href={item.href}>{item.label}</Link>:<span aria-current="page">{item.label}</span>}</li>)}</ol></nav>;
}
function PublicFrame({children}:{children:React.ReactNode}){return <><main id="main-content" className="public-content">{children}</main><SiteFooter/></>}
export function IndustryPhoto({id,className=""}:{id:SolutionId;className?:string}){
 return <div className={`industry-photo photo-${solutions[id].photo} ${className}`} aria-hidden="true"><div/></div>;
}
async function PublicEnding({title,description}:{title:string;description:string}){
 const p=await getTranslations("public");
 return <section className="public-ending"><div className="shell public-ending-inner"><div><h2>{title}</h2><p>{description}</p></div><div className="public-ending-actions"><Link href="/pricing" className={buttonClass("primary","lg")}>{p("actions.pricing")} <ArrowUpRight size={17} aria-hidden="true"/></Link><Link href="/project" className="public-stage-link">{p("actions.roadmap")} <ArrowRight size={16} aria-hidden="true"/></Link></div></div></section>;
}
async function ServiceCard({id}:{id:ServiceId}){
 const p=await getTranslations("public");const Icon=serviceIcons[id];
 return <article className="public-service-card"><span className="public-card-icon"><Icon size={25} aria-hidden="true"/></span><h2>{p(`services.${id}.name`)}</h2><p>{p(`services.${id}.summary`)}</p><Link href={serviceHref(id)} className="public-text-link">{p("actions.service",{name:p(`services.${id}.name`)})} <ArrowRight size={16} aria-hidden="true"/></Link></article>;
}
async function SolutionCard({id}:{id:SolutionId}){
 const p=await getTranslations("public");const Icon=solutionIcons[id];
 return <article className="public-solution-card"><Link className="solution-image-link" href={solutionHref(id)} aria-label={p("actions.solution",{name:p(`solutions.${id}.name`)})}><IndustryPhoto id={id}/></Link>
 <div className="solution-card-body"><span className="public-card-icon"><Icon size={21} aria-hidden="true"/></span><h2><Link href={solutionHref(id)}>{p(`solutions.${id}.name`)}</Link></h2><p>{p(`solutions.${id}.summary`)}</p><span className="solution-template">{p("labels.template")} · <strong>{solutions[id].template}</strong></span></div></article>;
}
export async function ServicesOverview(){
 const p=await getTranslations("public"),n=await getTranslations("nav");
 return <PublicFrame><Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("services")}]}/>
  <div className="public-index-hero shell"><h1>{p("serviceIndex.title")}</h1><p>{p("serviceIndex.description")}</p><span className="public-inline-status"><span/>{p("labels.preview")}</span></div>
  <section className="shell public-section public-service-grid">{serviceIds.map(id=><ServiceCard key={id} id={id}/>)}</section>
  <section className="shell public-callout"><div><h2>{p("serviceIndex.hybrid")}</h2><p>{p("serviceIndex.hybridDescription")}</p></div><Link href="/how-it-works" className={buttonClass("secondary")}>{n("how")} <ArrowRight size={16} aria-hidden="true"/></Link></section>
  <PublicEnding title={p("ending.title")} description={p("ending.description")}/>
 </PublicFrame>;
}
export async function SolutionsOverview(){
 const p=await getTranslations("public"),n=await getTranslations("nav");
 return <PublicFrame><Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("solutions")}]}/>
  <div className="public-index-hero shell"><h1>{p("solutionIndex.title")}</h1><p>{p("solutionIndex.description")}</p><span className="public-inline-status"><span/>{p("labels.preview")}</span></div>
  <section className="shell public-section public-solution-grid">{solutionIds.map(id=><SolutionCard key={id} id={id}/>)}</section>
  <p className="shell public-photo-note">{p("labels.photoNote")}</p>
  <PublicEnding title={p("ending.title")} description={p("ending.description")}/>
 </PublicFrame>;
}
export async function ServiceDetail({id,locale}:{id:ServiceId;locale:Locale}){
 const p=await getTranslations("public"),n=await getTranslations("nav"),q=await getTranslations("project");const Icon=serviceIcons[id];const prefix=`services.${id}`;
 const related=solutionIds.filter(s=>solutions[s].services.includes(id)).slice(0,3);
 return <PublicFrame><Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("services"),href:"/services"},{label:p(`${prefix}.name`)}]}/>
   <section className="service-stage"><div className="shell service-stage-inner"><div className="service-stage-copy"><span className="service-stage-label"><Icon size={20} aria-hidden="true"/>{p(`${prefix}.name`)}</span><h1>{p(`${prefix}.title`)}</h1><p>{p(`${prefix}.description`)}</p><Link href={id==="studio"?"/pricing?creation=managed#configure":id==="booking"?"/pricing?plan=professional#configure":id==="commerce"?"/pricing?plan=business#configure":"/pricing"} className={buttonClass("primary","lg")}>{p("actions.pricing")} <ArrowUpRight size={17} aria-hidden="true"/></Link><p className="stage-note">{p("labels.preview")}</p></div>
   <div className="service-visual"><div className="service-visual-head"><span className="visual-main-icon"><Icon size={27} aria-hidden="true"/></span><div><h2>{p(`${prefix}.name`)}</h2><p>{p("labels.plannedCapabilities")}</p></div></div><div className="service-visual-list">{serviceFeatureIds.map((feature,i)=><div key={feature}><span className="visual-index">{i+1}</span><span>{p(`${prefix}.features.${feature}.title`)}</span><span className="visual-mark" aria-hidden="true"/></div>)}</div><div className="visual-footer"><ShieldCheck size={16} aria-hidden="true"/>{p("labels.notLive")}</div></div></div></section>
   <section className="shell public-section"><div className="public-section-heading"><h2>{p("labels.whatYouGet")}</h2><p>{p(`${prefix}.benefit`)}</p></div><div className="public-feature-grid">{serviceFeatureIds.map(feature=><Card className="public-feature" key={feature}><Check size={22} aria-hidden="true"/><h3>{p(`${prefix}.features.${feature}.title`)}</h3><p>{p(`${prefix}.features.${feature}.description`)}</p></Card>)}</div></section>
   <section className="public-alt"><div className="shell public-section"><div className="public-section-heading"><h2>{p("labels.planFit")}</h2><p>{p(`${prefix}.planNote`)}</p></div><div className="service-plan-grid">{plans.filter(plan=>servicePlans[id].includes(plan.id)).map(plan=><Card key={plan.id} className="service-plan"><h3>{plan.id}</h3><div>{formatEuro(id==="studio"?plan.managedSetupCents:plan.monthlyCents,locale)} <small>{q(id==="studio"?"setup":"monthly")}</small></div><p>{p(id==="studio"?"labels.studioExtra":"labels.planPreview")}</p></Card>)}</div><p className="public-small-print">{q("pricingNote")}</p></div></section>
   {related.length>0&&<section className="shell public-section"><div className="public-section-heading"><h2>{p("labels.relatedSolutions")}</h2></div><div className="public-solution-grid related-grid">{related.map(s=><SolutionCard key={s} id={s}/>)}</div><Link href="/solutions" className="public-text-link more-link">{n("allSolutions")} <ArrowRight size={16} aria-hidden="true"/></Link></section>}
   <PublicEnding title={p("ending.title")} description={p("ending.description")}/>
 </PublicFrame>;
}
export async function SolutionDetail({id,locale}:{id:SolutionId;locale:Locale}){
 const p=await getTranslations("public"),n=await getTranslations("nav"),q=await getTranslations("project");const item=solutions[id],prefix=`solutions.${id}`;const plan=plans.find(pr=>pr.id===item.plan)!;
 return <PublicFrame><Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("solutions"),href:"/solutions"},{label:p(`${prefix}.name`)}]}/>
   <section className="shell solution-stage"><div className="solution-stage-copy"><span className="public-inline-status"><span/>{p("labels.preview")}</span><h1>{p(`${prefix}.title`)}</h1><p>{p(`${prefix}.description`)}</p><div className="actions"><Link href={`/pricing?plan=${item.plan}#configure`} className={buttonClass("primary","lg")}>{p("actions.pricing")} <ArrowUpRight size={17} aria-hidden="true"/></Link><Link href="/#templates" className={buttonClass("secondary","lg")}>{n("templates")}</Link></div></div><IndustryPhoto id={id} className="solution-hero-photo"/></section>
   <section className="shell public-section compact-section"><div className="public-section-heading"><h2>{p("labels.businessNeeds")}</h2><p>{p(`${prefix}.benefit`)}</p></div><div className="public-feature-grid three-features">{solutionFeatureIds.map(feature=><Card className="public-feature" key={feature}><Check size={22} aria-hidden="true"/><h3>{p(`${prefix}.features.${feature}.title`)}</h3><p>{p(`${prefix}.features.${feature}.description`)}</p></Card>)}</div></section>
   <section className="public-alt"><div className="shell public-section solution-fit-grid"><div><span className="public-card-icon"><LayoutTemplate size={24} aria-hidden="true"/></span><h2>{p("labels.template")} · <span className="capitalize">{item.template}</span></h2><p>{p(`${prefix}.template`)}</p><Link href={item.concept?"/#demo":"/#templates"} className="public-text-link">{p(item.concept?"actions.tryConcept":"actions.exploreConcepts")} <ArrowRight size={16} aria-hidden="true"/></Link><p className="public-small-print">{p(item.concept?"labels.conceptNote":"labels.futureTemplate")}</p></div>
   <Card className="solution-fit-plan"><h3>{p("labels.suggestedPlan")} · <span className="capitalize">{plan.id}</span></h3><div className="solution-plan-amount">{formatEuro(plan.monthlyCents,locale)} <small>{q("monthly")}</small></div><p>{p(`${prefix}.plan`)}</p><Link href={`/pricing?plan=${item.plan}#configure`} className="public-text-link">{p("actions.pricing")} <ArrowRight size={16} aria-hidden="true"/></Link><p className="public-small-print">{q("pricingNote")}</p></Card></div></section>
   <section className="shell public-section"><div className="public-section-heading"><h2>{p("labels.relatedServices")}</h2></div><div className="public-service-grid related-grid">{item.services.map(s=><ServiceCard key={s} id={s}/>)}</div><p className="public-photo-note">{p("labels.photoNote")}</p></section>
   <PublicEnding title={p("ending.title")} description={p("ending.description")}/>
 </PublicFrame>;
}
export async function HowItWorks(){
 const p=await getTranslations("public"),n=await getTranslations("nav"),h=await getTranslations("home");
 return <PublicFrame><Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("how")}]}/>
 <header className="shell public-index-hero"><h1>{p("how.title")}</h1><p>{p("how.description")}</p><span className="public-inline-status"><span/>{p("labels.preview")}</span></header>
 <section className="shell public-section compact-section"><div className="public-feature-grid two-features"><Card className="public-feature"><LayoutTemplate size={28}/><h2>{h("selfTitle")}</h2><p>{p("how.self")}</p><Link href="/#templates" className="public-text-link">{n("templates")} <ArrowRight size={16} aria-hidden="true"/></Link></Card><Card className="public-feature"><Sparkles size={28}/><h2>{h("managedTitle")}</h2><p>{p("how.managed")}</p><Link href="/services/studio" className="public-text-link">{p("services.studio.name")} <ArrowRight size={16} aria-hidden="true"/></Link></Card></div></section>
 <section className="public-alt"><div className="shell public-section journey-section"><div className="public-section-heading"><h2>{p("how.stepsTitle")}</h2><p>{p("how.stepsDescription")}</p></div><ol className="journey-list">{journeyIds.map((step,i)=><li key={step}><span>{i+1}</span><div><h3>{p(`how.steps.${step}.title`)}</h3><p>{p(`how.steps.${step}.description`)}</p></div></li>)}</ol></div></section>
 <section className="shell public-section"><h2 className="public-h2">{p("how.questions")}</h2><div className="public-mini-faq">{(["ownership","support","ready"] as const).map(id=><details key={id}><summary>{p(`how.faq.${id}.q`)}<Plus size={18}/></summary><p>{p(`how.faq.${id}.a`)}</p></details>)}</div></section>
 <PublicEnding title={p("ending.title")} description={p("ending.description")}/>
 </PublicFrame>;
}
export async function About(){
 const p=await getTranslations("public"),n=await getTranslations("nav");
 return <PublicFrame><Breadcrumbs label={p("labels.breadcrumb")} items={[{label:n("home"),href:"/"},{label:n("about")}]}/>
 <section className="shell about-stage"><div><span className="public-inline-status"><span/>{p("labels.preview")}</span><h1>{p("about.title")}</h1><p>{p("about.description")}</p><p>{p("about.origin")}</p></div><div className="about-brand-panel"><span className="brand-mark about-mark" aria-hidden="true"><span/><span/></span><strong>{brand.name}.</strong><p>{p("about.motto")}</p></div></section>
 <section className="shell public-section"><div className="public-section-heading"><h2>{p("about.principlesTitle")}</h2></div><div className="public-feature-grid three-features">{(["local","choice","trust"] as const).map((id,i)=><Card key={id} className="public-feature">{i===0?<Globe size={26}/>:i===1?<LayoutTemplate size={26}/>:<ShieldCheck size={26}/>}<h3>{p(`about.principles.${id}.title`)}</h3><p>{p(`about.principles.${id}.description`)}</p></Card>)}</div></section>
 <section className="shell public-callout"><div><h2>{p("about.founderTitle")}</h2><p>{p("about.founderDescription",{name:brand.founder})}</p></div><Link href="/project" className={buttonClass("secondary")}>{p("actions.roadmap")} <ArrowRight size={16} aria-hidden="true"/></Link></section>
 <PublicEnding title={p("ending.title")} description={p("ending.description")}/>
 </PublicFrame>;
}
