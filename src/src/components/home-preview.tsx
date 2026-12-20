import { ArrowUpRight, Menu } from "lucide-react";
import { concepts, type ConceptId } from "@/config/home";

export type PreviewCopy = { headline: string; tagline: string; action: string; about: string; contact: string };
export function ConceptSite({concept, copy, color, compact = false}: {concept: ConceptId; copy: PreviewCopy; color?: string; compact?: boolean}) {
  const item = concepts.find(c => c.id === concept)!;
  return <div className={`concept-site concept-${item.photo}${compact ? " concept-compact" : ""}`} style={{"--concept-accent":color ?? item.color} as React.CSSProperties}>
    <div className="concept-nav">
      <strong>{item.brand.toUpperCase()}<span>.</span></strong>
      <span className="concept-nav-links">{copy.about} &nbsp; {copy.contact}</span>
      <Menu size={14} className="concept-menu" aria-hidden="true"/>
    </div>
    <div className="concept-photo">
      <div className="concept-photo-shade"/>
      <div className="concept-photo-text"><span>{copy.tagline}</span><strong>{copy.headline}</strong><span className="concept-action">{copy.action}<ArrowUpRight size={12} aria-hidden="true"/></span></div>
    </div>
    <div className="concept-bottom"><span>{item.brand} / {copy.about}</span><span className="concept-line"/></div>
  </div>;
}
export function Chrome({children, address, className = ""}: {children: React.ReactNode; address: string; className?: string}) {
  return <div className={`browser-chrome ${className}`}><div className="browser-bar"><span className="browser-dots" aria-hidden="true"><i/><i/><i/></span><span className="browser-address">{address}</span><span className="browser-end" aria-hidden="true">···</span></div>{children}</div>;
}
