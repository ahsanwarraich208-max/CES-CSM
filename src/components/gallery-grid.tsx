"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import type { MediaLayout } from "@/lib/media-layout";
import { useState } from "react";
import { MediaViewer } from "@/components/media-viewer";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";

type GalleryAsset = {
  src: string;
  title: string;
  description: string;
  mediaType: "IMAGE" | "VIDEO";
  layout?: MediaLayout;
};

function wrapIndex(index: number, length: number) {
  return (index + length) % length;
}

export function GalleryGrid({ items }: { items: GalleryAsset[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  function moveCarousel(direction: number) {
    setActiveIndex((index) => wrapIndex(index + direction, items.length));
  }

  function openPhoto(index: number) {
    setSelected(index);
  }

  if (!items.length) return <p className="events-empty">Gallery photos and videos will appear here as they are added.</p>;

  return (
    <>
      {!showAll && (
        <div className="gallery-coverflow-wrap">
          <button
            className="gallery-arrow gallery-arrow-left"
            type="button"
            aria-label="Previous gallery photo"
            onClick={() => moveCarousel(-1)}
          >
            <ArrowLeft size={22} />
          </button>
          <div className="gallery-coverflow" aria-label="Featured gallery photos">
            {[-2, -1, 0, 1, 2].map((offset) => {
              const index = wrapIndex(activeIndex + offset, items.length);
              const photo = items[index];
              return (
                <button
                  className={`gallery-coverflow-card gallery-coverflow-offset-${offset}`}
                  key={`${offset}-${photo.src}`}
                  type="button"
                  aria-label={
                    offset === 0
                      ? `Open ${photo.mediaType.toLowerCase()}: ${photo.title}`
                      : `Show ${photo.mediaType.toLowerCase()}: ${photo.title}`
                  }
                  aria-current={offset === 0}
                  onClick={() => {
                    if (offset === 0) {
                      openPhoto(index);
                    } else {
                      setActiveIndex(index);
                    }
                  }}
                >
                  {photo.mediaType === "VIDEO"
                    ? <span className="gallery-video-placeholder"><Play size={28} fill="currentColor" /></span>
                    : <Image src={photo.src} alt={photo.title} fill unoptimized sizes="(max-width: 650px) 78vw, 58vw" />}
                  <span className="gallery-overlay"><strong>{photo.title}</strong></span>
                </button>
              );
            })}
          </div>
          <button
            className="gallery-arrow gallery-arrow-right"
            type="button"
            aria-label="Next gallery photo"
            onClick={() => moveCarousel(1)}
          >
            <ArrowRight size={22} />
          </button>
          <p className="gallery-coverflow-caption" aria-live="polite">
            {items[activeIndex].title}
          </p>
        </div>
      )}
      <div className="gallery-all-control">
        <button
          className="button button-secondary"
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((visible) => !visible)}
        >
          {showAll ? "Back to featured photos" : "View all photos"}
        </button>
      </div>
      {showAll && (
        <div className="gallery-grid">
          {items.map((photo, index) => (
            <button
              className="gallery-item"
              data-shape={photo.layout?.shape ?? "landscape"}
              style={{ "--grid-size": photo.layout?.size ?? 5 } as CSSProperties}
              key={photo.src}
              onClick={() => openPhoto(index)}
              aria-label={`Open ${photo.mediaType.toLowerCase()}: ${photo.title}`}
            >
              {photo.mediaType === "VIDEO"
                ? <video src={photo.src} muted playsInline preload="metadata" aria-label={photo.title} />
                : <Image src={photo.src} alt={photo.title} fill unoptimized sizes="(max-width: 650px) 50vw, 25vw" />}
              <span className="gallery-overlay"><strong>{photo.title}</strong></span>
            </button>
          ))}
        </div>
      )}
      {selected !== null && <MediaViewer items={items} selected={selected} onSelect={setSelected} onClose={() => setSelected(null)} />}
    </>
  );
}
