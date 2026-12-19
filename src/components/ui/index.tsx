import type {
  ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes
} from "react";
import { LoaderCircle } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type Tone = "neutral" | "info" | "success" | "warning" | "danger";
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className = "") {
  return ["button", `button-${variant}`, `button-${size}`, className].filter(Boolean).join(" ");
}
export function Button({variant = "primary", size = "md", busy = false, disabled, className, children, type = "button", ...props}:
  ButtonHTMLAttributes<HTMLButtonElement> & {variant?: ButtonVariant; size?: ButtonSize; busy?: boolean}) {
  return <button {...props} type={type} className={buttonClass(variant, size, className)}
    disabled={disabled || busy} aria-busy={busy || undefined}>
    {busy && <LoaderCircle className="spinner" size={16} aria-hidden="true"/>}{children}
  </button>;
}
export function Card({className = "", children, ...props}: HTMLAttributes<HTMLElement>) {
  return <article {...props} className={`ui-card ${className}`}>{children}</article>;
}
export function Badge({tone = "neutral", children}: {tone?: Tone; children: ReactNode}) {
  return <span className={`ui-badge tone-${tone}`}>{children}</span>;
}
export function Alert({tone = "info", title, children, live = false}: {tone?: Tone; title: string; children?: ReactNode; live?: boolean}) {
  return <div className={`ui-alert tone-${tone}`} role={live ? (tone === "danger" ? "alert" : "status") : undefined}>
    <strong>{title}</strong>{children && <div>{children}</div>}
  </div>;
}
export function Field({id, label, hint, error, children}: {id: string; label: string; hint?: string; error?: string; children: ReactNode}) {
  return <div className="ui-field">
    <label htmlFor={id}>{label}</label>{children}
    {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>;
}
export function Input({className = "", ...props}: InputHTMLAttributes<HTMLInputElement> & {ref?: React.Ref<HTMLInputElement>}) {
  return <input {...props} className={`ui-input ${className}`}/>;
}
export function Select({className = "", ...props}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`ui-input ui-select ${className}`}/>;
}
export function Textarea({className = "", ...props}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`ui-input ui-textarea ${className}`}/>;
}
export function Checkbox({children, className = "", ...props}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {children: ReactNode}) {
  return <label className={`ui-checkbox ${className}`}><input {...props} type="checkbox"/><span>{children}</span></label>;
}
