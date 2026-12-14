"use client";
import { useState, type CSSProperties } from "react";
import type { MediaLayout } from "@/lib/media-layout";
import Image from "next/image";
import { MediaViewer } from "@/components/media-viewer";

type PageMediaItem = { id: string; title: string; description: string; url: string; type: string; layout?: MediaLayout };

export function PageMediaGallery({ items, className = "" }: { items: PageMediaItem[]; className?: string }) {
  const [selected, setSelected] = useState<number | null>(null);
  if (!items.length) return null;

  return <><div className={`page-media-gallery ${className}`.trim()}>
    {items.map((item, index) => <figure className="page-media-card" key={item.id} data-shape={item.layout?.shape ?? "landscape"} style={{ "--grid-size": item.layout?.size ?? 7 } as CSSProperties}>
      <div className="page-media-frame">
        {item.type === "VIDEO"
          ? <video src={item.url} controls preload="metadata" aria-label={item.title} />
          : <button type="button" className="page-media-open" onClick={() => setSelected(index)} aria-label={`Open photo: ${item.title || "Community moment"}`}><Image src={item.url} alt={item.title} fill unoptimized sizes="(max-width: 650px) 100vw, 33vw" /></button>}
      </div>
      {(item.title || item.description) && <figcaption><strong>{item.title}</strong>{item.description && <span>{item.description}</span>}</figcaption>}
    </figure>)}
  </div>{selected !== null && <MediaViewer items={items.map((item) => ({ src: item.url, title: item.title, description: item.description, mediaType: item.type === "VIDEO" ? "VIDEO" : "IMAGE" }))} selected={selected} onSelect={setSelected} onClose={() => setSelected(null)} />}</>;
}
