"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Monitor, Smartphone, Paintbrush, RotateCcw, PanelTop, Check, ArrowUpRight } from "lucide-react";
import { Button, Input, Field } from "@/components/ui";
import { concepts, palette, type ConceptId } from "@/config/home";
import { Chrome, ConceptSite } from "./home-preview";

export function HomeDemo() {
  const t = useTranslations("landing");
  const [id, setId] = useState<ConceptId>("forma");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [headline, setHeadline] = useState("");
  const [color, setColor] = useState<string>(concepts[0].color);
  const item = concepts.find(c => c.id === id)!;
  const title = headline.trim() || t(`concepts.${id}.headline`);
  function choose(next: ConceptId) { setId(next);setHeadline("");setColor(concepts.find(c => c.id === next)!.color); }
  function reset() { choose("forma");setDevice("desktop"); }
  return <div className="demo-workspace" data-testid="home-demo">
    <div className="demo-topbar"><div><span className="demo-icon"><PanelTop size={17} aria-hidden="true"/></span><strong>{t("demo.workspace")}</strong><span className="demo-status">{t("demo.local")}</span></div>
      <div className="demo-device" role="group" aria-label={t("demo.device")}>
        <button type="button" aria-label={t("demo.desktop")} aria-pressed={device === "desktop"} onClick={()=>setDevice("desktop")}><Monitor size={18}/></button>
        <button type="button" aria-label={t("demo.mobile")} aria-pressed={device === "mobile"} onClick={()=>setDevice("mobile")}><Smartphone size={18}/></button>
      </div>
    </div>
    <div className="demo-body">
      <div className="demo-controls">
        <h3>{t("demo.controls")}</h3>
        <div className="demo-templates" role="group" aria-label={t("demo.template")}>
          {concepts.map(c=><button type="button" key={c.id} aria-pressed={id===c.id} onClick={()=>choose(c.id)}><span className="concept-mini-color" style={{background:c.color}}/><span><strong>{c.brand}</strong><small>{t(`concepts.${c.id}.industry`)}</small></span>{id===c.id && <Check size={16} aria-hidden="true"/>}</button>)}
        </div>
        <Field id="demo-headline" label={t("demo.headline")}><Input id="demo-headline" value={headline} placeholder={t(`concepts.${id}.headline`)} maxLength={70} onChange={e=>setHeadline(e.target.value)}/></Field>
        <div className="demo-palette"><span><Paintbrush size={15} aria-hidden="true"/> {t("demo.color")}</span><div role="group" aria-label={t("demo.color")}>{palette.map((hex,i)=><button type="button" key={hex} style={{background:hex}} aria-label={t(`demo.colors.${i}`)} aria-pressed={color===hex} onClick={()=>setColor(hex)}>{color===hex && <Check size={16} aria-hidden="true"/>}</button>)}</div></div>
        <Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={15} aria-hidden="true"/>{t("demo.reset")}</Button>
      </div>
      <div className="demo-canvas">
        <div className={`demo-frame demo-frame-${device}`} data-testid="demo-frame"><Chrome address={`${item.id}.example`}><ConceptSite concept={id} color={color} compact={device==="mobile"} copy={{headline:title,tagline:t(`concepts.${id}.tagline`),action:t(`concepts.${id}.action`),about:t("concepts.about"),contact:t("concepts.contact")}}/></Chrome></div>
        <p className="demo-disclaimer"><ArrowUpRight size={14} aria-hidden="true"/>{t("demo.note")}</p>
      </div>
    </div>
  </div>;
}
