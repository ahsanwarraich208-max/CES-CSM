"use client";
import Image from "next/image";
import { useState } from "react";
import { MediaViewer, type ViewerItem } from "@/components/media-viewer";

export function EventPhotoGallery({ title, photos, media }: { title: string; photos: string[]; media: string[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const items: ViewerItem[] = [
    ...photos.map((src, index) => ({ src, title: `${title} · Photo ${index + 1}`, description: "", mediaType: "IMAGE" as const })),
    ...media.map((src, index) => ({ src, title: `${title} · Media ${index + 1}`, description: "", mediaType: src.startsWith("data:video/") || /\.(mp4|webm)(?:$|\?)/i.test(src) ? "VIDEO" as const : "IMAGE" as const })),
  ];
  return <><div className="detail-gallery">{items.map((item, index) => item.mediaType === "VIDEO" ? <video key={`${item.src}-${index}`} controls preload="metadata" aria-label={item.title} src={item.src} /> : <button className="detail-gallery-open" key={`${item.src}-${index}`} type="button" onClick={() => setSelected(index)} aria-label={`Open ${item.title}`}><Image src={item.src} alt={item.title} width={800} height={540} unoptimized /></button>)}</div>{selected !== null && <MediaViewer items={items} selected={selected} onSelect={setSelected} onClose={() => setSelected(null)} />}</>;
}
