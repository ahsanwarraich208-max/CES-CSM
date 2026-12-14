"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

export type ViewerItem = { src: string; title: string; description: string; mediaType: "IMAGE" | "VIDEO" };

export function MediaViewer({ items, selected, onSelect, onClose }: { items: ViewerItem[]; selected: number; onSelect: (index: number) => void; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const item = items[selected];

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);

  if (!item) return null;
  const move = (step: number) => onSelect((selected + step + items.length) % items.length);
  return createPortal(<div className="media-viewer-backdrop" onClick={onClose}>
    <div className="media-viewer" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="media-viewer-title" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
      const inVideo = event.target instanceof HTMLElement && event.target.tagName === "VIDEO";
      if (!inVideo && event.key === "ArrowLeft" && items.length > 1) { event.preventDefault(); move(-1); }
      if (!inVideo && event.key === "ArrowRight" && items.length > 1) { event.preventDefault(); move(1); }
      if (event.key === "Tab") {
        const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), video[controls], a[href]") ?? []);
        if (!controls.length) return;
        const current = controls.indexOf(document.activeElement as HTMLElement);
        if (event.shiftKey && (current <= 0)) { event.preventDefault(); controls[controls.length - 1].focus(); }
        else if (!event.shiftKey && current === controls.length - 1) { event.preventDefault(); controls[0].focus(); }
      }
    }}>
      <div className="media-viewer-top"><span>CES / CSM GALLERY</span><span className="media-viewer-count">{selected + 1} / {items.length}</span><button ref={closeRef} type="button" className="media-viewer-close" onClick={onClose} aria-label="Close viewer"><X size={20} /></button></div>
      <div className="media-viewer-stage">
        {item.mediaType === "VIDEO" ? <video key={item.src} src={item.src} controls autoPlay playsInline aria-label={item.title || "Gallery video"} /> : <Image key={item.src} src={item.src} alt={item.title || "Gallery photo"} width={1600} height={1100} sizes="(max-width: 700px) 95vw, 85vw" unoptimized />}
      </div>
      <div className="media-viewer-bottom"><div><span className="media-viewer-label">{item.mediaType === "VIDEO" ? "VIDEO" : "PHOTOGRAPH"}</span><h2 id="media-viewer-title">{item.title || "Community moment"}</h2>{item.description && <p>{item.description}</p>}</div>{items.length > 1 && <div className="media-viewer-controls"><button type="button" onClick={() => move(-1)} aria-label="Previous item"><ArrowLeft size={19} /></button><button type="button" onClick={() => move(1)} aria-label="Next item"><ArrowRight size={19} /></button></div>}</div>
    </div>
  </div>, document.body);
}
