"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

export function ParallaxHero({ media }: { media: { type: "IMAGE" | "VIDEO"; url: string; posterUrl: string | null } | null }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (prefersReducedMotion.matches) {
      videoRef.current?.pause();
      return;
    }

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const section = sectionRef.current;
        if (!section) return;
        const sectionTop = section.getBoundingClientRect().top + window.scrollY;
        const progress = Math.max(0, Math.min(1, (window.scrollY - sectionTop) / window.innerHeight));
        if (videoRef.current) videoRef.current.style.transform = `translate3d(0, ${progress * 54}px, 0) scale(1.12)`;
        if (contentRef.current) {
          contentRef.current.style.transform = `translate3d(0, ${progress * -55}px, 0)`;
          contentRef.current.style.opacity = String(1 - progress * 0.2);
        }
        if (footerRef.current) footerRef.current.style.transform = `translate3d(0, ${progress * -75}px, 0)`;
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <section className="parallax-hero" ref={sectionRef}>
    <div className="parallax-hero-stage">
      {media?.type === "VIDEO"
        ? <video
          ref={videoRef}
          className="parallax-hero-video"
          src={media.url}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster={media.posterUrl ?? undefined}
          aria-hidden="true"
        />
        : media && <Image className="parallax-hero-video" src={media.url} alt="" fill priority unoptimized sizes="100vw" />}
      <div className="parallax-hero-shade" />
      <div className="parallax-hero-content" ref={contentRef}>
        <span className="hero-kicker">GIFT University · Community Engagement Society</span>
        <h1>Empowering students.<br /><em>Engaging communities.</em></h1>
        <p>We bring people together through mentorship, meaningful events, and practical acts of care that make our campus feel more connected.</p>
        <div className="hero-actions">
          <Link className="button button-primary" href="/join">Join CES <ArrowUpRight size={16} /></Link>
          <Link className="button button-outline" href="/events">Explore events <ArrowRight size={15} /></Link>
        </div>
      </div>
      <div className="hero-bottom" ref={footerRef}>
        <div className="hero-bottom-inner"><span>Community grows when we show up for one another.</span><a className="hero-scroll" href="#home-mission">Discover what brings us together <span aria-hidden="true">↓</span></a></div>
      </div>
    </div>
  </section>;
}
