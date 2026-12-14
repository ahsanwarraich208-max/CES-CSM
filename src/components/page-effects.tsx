"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const revealTargets = [
  ".section-head",
  ".pillar-card",
  ".involvement-step",
  ".event-card",
  ".team-profile-card",
  ".activity-card",
  ".relationship-card",
  ".timeline-item",
  ".gallery-item",
  ".gallery-coverflow",
  ".community-video-player",
  ".cta-panel",
  ".discovery-card",
  ".pathway-row",
  ".explore-next-card",
  ".detail-steps article",
  ".growth-milestone-card",
  ".people-intro-inner",
  ".about-narrative",
  ".contact-details",
  ".form-card",
  ".topic-story-grid",
  ".topic-method-heading",
  ".topic-method-grid article",
  ".topic-checklist",
  ".topic-related-grid a",
  ".shared-campus-copy",
  ".shared-campus-visual",
  ".involved-copy",
  ".home-community-preview",
  ".achievement-card",
  ".home-stat",
  ".involved-image",
  ".shared-campus-paths > div",
  ".activity-feature",
  ".about-feature",
  ".team-member-card",
  ".contact-info-item",
  ".topic-practice-grid article",
  ".event-detail-section",
];

export function PageEffects() {
  const pathname = usePathname();

  useEffect(() => {
    const preventContextMenu = (event: MouseEvent) => {
      // Keep the standard editing menu available in forms and editable content.
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
    };
    document.addEventListener("contextmenu", preventContextMenu);
    return () => document.removeEventListener("contextmenu", preventContextMenu);
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname === "/login") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const main = document.querySelector("main");
    if (main) {
      main.classList.remove("page-transition");
      void main.offsetHeight;
      main.classList.add("page-transition");
    }

    if (!("IntersectionObserver" in window)) return;
    const selector = revealTargets.join(",");
    const targets = new Set<Element>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-visible");
          else if (entry.boundingClientRect.bottom <= 0 || entry.boundingClientRect.top >= window.innerHeight) entry.target.classList.remove("is-visible");
        });
      },
      { rootMargin: "0px", threshold: 0.05 },
    );

    const variants = ["reveal-up", "reveal-left", "reveal-right", "reveal-scale"];
    const register = (target: Element) => {
      if (targets.has(target)) return;
      target.classList.add("scroll-reveal", variants[targets.size % variants.length]);
      targets.add(target);
      observer.observe(target);
    };
    const registerWithin = (root: Element) => {
      if (root.matches(selector)) register(root);
      root.querySelectorAll(selector).forEach(register);
    };
    if (main) registerWithin(main);
    const changes = new MutationObserver((mutations) => {
      for (const mutation of mutations) for (const node of mutation.addedNodes) if (node instanceof Element) registerWithin(node);
    });
    if (main) changes.observe(main, { childList: true, subtree: true });

    return () => { changes.disconnect(); observer.disconnect(); targets.forEach((target) => target.classList.remove("scroll-reveal", "is-visible", ...variants)); };
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname === "/login") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (motion.matches || !pointer.matches) return;
    const halo = document.createElement("div");
    halo.className = "cursor-halo";
    halo.setAttribute("aria-hidden", "true");
    document.body.appendChild(halo);
    let frame = 0;
    let x = -100, y = -100;
    const move = (event: PointerEvent) => {
      x = event.clientX; y = event.clientY;
      halo.classList.add("cursor-halo-visible");
      halo.classList.toggle("cursor-halo-active", event.target instanceof Element && !!event.target.closest("a, button, [role='button']"));
      if (!frame) frame = requestAnimationFrame(() => { halo.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`; frame = 0; });
    };
    const hide = () => halo.classList.remove("cursor-halo-visible");
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", hide); window.removeEventListener("blur", hide); cancelAnimationFrame(frame); halo.remove(); };
  }, [pathname]);

  return null;
}
