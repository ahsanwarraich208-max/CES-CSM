"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";

type StoryClip = { id: string; title: string; description: string; url: string; posterUrl: string | null };
type StorySection = { eyebrow: string; title: string; description: string };

export function CommunityVideo({ clips, section }: { clips: StoryClip[]; section: StorySection }) {
  const [activeClip, setActiveClip] = useState(0);
  if (!clips.length) return null;
  const activeIndex = clips[activeClip] ? activeClip : 0;
  const active = clips[activeIndex];

  return (
    <section className="community-video-section">
      <div className="container">
        <div className="community-video-heading">
          <div>
            <span className="eyebrow">{section.eyebrow}</span>
            <h2>{section.title}</h2>
          </div>
          <p>{section.description}</p>
        </div>
        <div className="community-video-layout">
          <div className="community-video-copy">
            <span className="community-video-label">CES · Community stories</span>
            <h3>{active.title}</h3>
            <p>{active.description}</p>
            <Link className="text-link" href="/about">Learn more <ArrowUpRight size={15} /></Link>
            <div className="community-video-thumbnails" aria-label="Choose a video preview">
              {clips.map((clip, index) => (
                <button
                  type="button"
                  className={`community-video-thumb${activeIndex === index ? " is-active" : ""}`}
                  key={clip.id}
                  aria-pressed={activeIndex === index}
                  onClick={() => setActiveClip(index)}
                >
                  <span className="community-video-thumb-image">
                    {clip.posterUrl && <Image src={clip.posterUrl} alt="" fill sizes="100px" unoptimized />}
                    <span><Play size={14} fill="currentColor" /></span>
                  </span>
                  <span>{clip.title}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="community-video-player">
            <video
              key={active.id}
              src={active.url}
              controls
              playsInline
              preload="none"
              poster={active.posterUrl ?? undefined}
              aria-label={`Community video: ${active.title}`}
            >
              Your browser does not support HTML video.
            </video>
            <div className="community-video-caption">
              <span>{active.title}</span>
              <span>CES · GIFT University</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
