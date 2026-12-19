"use client";
import { useEffect, useRef, useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./index";

export function Dialog({open, onClose, title, closeLabel, children}: {open: boolean; onClose: () => void; title: string; closeLabel: string; children: ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    else if (!open && node.open) node.close();
    return () => { if (node.open) node.close(); };
  }, [open]);
  return <dialog ref={dialog} className="ui-dialog" aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="dialog-heading">
      <h2 id={titleId}>{title}</h2>
      <Button variant="ghost" size="sm" className="icon-button" aria-label={closeLabel} onClick={onClose}><X size={20} aria-hidden="true"/></Button>
    </div>
    {children}
  </dialog>;
}
