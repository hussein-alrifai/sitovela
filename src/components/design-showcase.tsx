"use client";
import { useState, useRef, type CSSProperties, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Check, RotateCcw, Info } from "lucide-react";
import { Alert, Badge, Button, Card, Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";

const brandSwatches = [
  ["midnight", "#0A101C"], ["electric", "#2459E0"], ["sky", "#729BFF"],
  ["cloud", "#F5F7FB"], ["slate", "#64748B"]
] as const;
const semantic = ["bg", "surface", "text", "text-muted", "accent", "border"] as const;
const sections = ["colors", "typography", "spacing", "controls", "feedback", "forms"] as const;
type Example = {name: string; category: string; notes: string; biling: boolean};
const initial: Example = {name: "Studio Demo", category: "professional", notes: "", biling: true};

export function DesignShowcase() {
  const t = useTranslations("design");
  const [action, setAction] = useState<"clicked"|"reset"|null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft,setDraft] = useState<Example>(initial);
  const [saved,setSaved] = useState<Example|null>(null);
  const [error,setError] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft.name.trim()) { setError(true); nameInput.current?.focus(); return; }
    setError(false); setSaved({...draft, name:draft.name.trim(), notes:draft.notes.trim()});
  }
  function reset() { setSaved(null);setDraft(initial);setError(false);setAction("reset"); }

  return <div className="design-layout">
    <nav className="design-nav" aria-label={t("sections")}>
      {sections.map(id => <a key={id} href={`#${id}`}>{t(id)}</a>)}
    </nav>
    <div className="design-main">
      <section id="colors" className="design-section">
        <h2>{t("colors")}</h2><p>{t("colorsDescription")}</p>
        <div className="swatches">
          {brandSwatches.map(([name,color])=><div className="swatch" key={name}>
            <div className="swatch-color" style={{"--swatch":color} as CSSProperties}/>
            <div className="swatch-info"><strong>{t(`swatches.${name}`)}</strong><code>{color}</code></div>
          </div>)}
        </div>
        <div className="semantic-grid">
          {semantic.map(token=><div key={token} className="semantic-item"><span className="semantic-sample" style={{background:`var(--${token})`}} aria-hidden="true"/><div><strong>{t(`token_${token}`)}</strong><br/><code>--{token}</code></div></div>)}
        </div>
      </section>
      <section id="typography" className="design-section">
        <h2>{t("typography")}</h2>
        <div className="type-grid">
          <Card className="type-card"><span className="type-name">Manrope Variable · 400–800</span><p className="type-sample display-sample">{t("typeDisplay")}</p><p className="type-detail">{t("typeDisplayNote")}</p></Card>
          <Card className="type-card"><span className="type-name">Inter Variable · 400–700</span><p className="type-sample body-sample">Aa Bb Cc</p><p className="type-detail">{t("typeBodyNote")}</p></Card>
        </div>
      </section>
      <section id="spacing" className="design-section">
        <h2>{t("spacing")}</h2>
        <Card className="demo-panel">
          <p className="demo-row-label">{t("spacingScale")}</p>
          <div className="scale-row">{[4,8,12,16,24,32,48,64].map(size=><div className="space-example" key={size}><span className="space-bar" style={{"--example":`${size}px`} as CSSProperties}/>{size}px</div>)}</div>
          <div className="divider"/>
          <p className="demo-row-label">{t("radiusScale")}</p>
          <div className="scale-row">{[8,12,18,24,999].map(size=><div className="space-example" key={size}><span className="radius-example" style={{"--example":`${size}px`} as CSSProperties}/>{size === 999 ? t("pill") : `${size}px`}</div>)}</div>
        </Card>
      </section>
      <section id="controls" className="design-section">
        <h2>{t("controls")}</h2><p>{t("controlsDescription")}</p>
        <Card className="demo-panel">
          <div className="demo-row"><Button onClick={()=>setAction("clicked")}>{t("primary")}<ArrowUpRight size={16} aria-hidden="true"/></Button><Button variant="secondary" onClick={()=>setAction("reset")}><RotateCcw size={15} aria-hidden="true"/>{t("resetFeedback")}</Button><Button variant="ghost" onClick={()=>setDialogOpen(true)}>{t("openDialog")}</Button><Button disabled>{t("disabled")}</Button></div>
          <div className="demo-feedback">{action ? <Alert tone={action==="clicked"?"success":"info"} live title={t(action === "clicked" ? "clicked" : "feedbackReset")}/> : <p className="demo-row-label">{t("tryButton")}</p>}</div>
          <Dialog open={dialogOpen} onClose={()=>setDialogOpen(false)} title={t("dialogTitle")} closeLabel={t("close")}>
            <p className="muted">{t("dialogBody")}</p>
            <div className="dialog-actions"><Button variant="secondary" onClick={()=>setDialogOpen(false)}>{t("close")}</Button><Button variant="danger" onClick={()=>{reset();setDialogOpen(false);}}>{t("resetDemo")}</Button></div>
          </Dialog>
        </Card>
      </section>
      <section id="feedback" className="design-section">
        <h2>{t("feedback")}</h2>
        <div className="demo-row">
          {(["neutral","info","success","warning","danger"] as const).map(tone=><Badge key={tone} tone={tone}>{t(tone)}</Badge>)}
        </div>
        <div className="status-grid">
          <Alert tone="success" title={t("successTitle")}>{t("successDescription")}</Alert>
          <Alert tone="warning" title={t("warningTitle")}>{t("warningDescription")}</Alert>
        </div>
      </section>
      <section id="forms" className="design-section">
        <h2>{t("forms")}</h2><p>{t("formDescription")}</p>
        <div className="form-grid">
          <Card><form className="form-stack" onSubmit={submit} noValidate>
            <Field id="demo-name" label={t("siteName")} hint={t("siteNameHint")} error={error?t("required"):undefined}>
              <Input ref={nameInput} id="demo-name" value={draft.name} onChange={e=>{setDraft({...draft,name:e.target.value});if(error && e.target.value.trim())setError(false);}} maxLength={60}
                required aria-invalid={error} aria-describedby={error?"demo-name-hint demo-name-error":"demo-name-hint"}/>
            </Field>
            <Field id="demo-category" label={t("category")}>
              <Select id="demo-category" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>
                {["professional","restaurant","shop"].map(category=><option key={category} value={category}>{t(`category_${category}`)}</option>)}
              </Select>
            </Field>
            <Field id="demo-notes" label={t("notes")}><Textarea id="demo-notes" value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})} maxLength={180} placeholder={t("notesPlaceholder")}/></Field>
            <Checkbox checked={draft.biling} onChange={e=>setDraft({...draft,biling:e.target.checked})}>{t("bilingual")}</Checkbox>
            <div className="demo-row"><Button type="submit">{t("preview")}<Check size={16} aria-hidden="true"/></Button><Button variant="secondary" onClick={reset}>{t("resetDemo")}</Button></div>
          </form></Card>
          <Card className="form-preview" aria-live="polite">
            <h3>{t("previewTitle")}</h3>
            {saved ? <>
              <Badge tone="success">{t("previewReady")}</Badge>
              <dl><div><dt>{t("siteName")}</dt><dd>{saved.name}</dd></div><div><dt>{t("category")}</dt><dd>{t(`category_${saved.category}`)}</dd></div><div><dt>{t("bilingual")}</dt><dd>{saved.biling?t("yes"):t("no")}</dd></div>{saved.notes && <div><dt>{t("notes")}</dt><dd>{saved.notes}</dd></div>}</dl>
            </> : <Alert title={t("previewEmpty")}><Info size={15} className="inline" aria-hidden="true"/> {t("previewHelp")}</Alert>}
          </Card>
        </div>
      </section>
      <p className="design-foot">{t("footer")}</p>
    </div>
  </div>;
}
