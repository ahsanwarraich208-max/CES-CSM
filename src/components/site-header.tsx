"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  ["About", "/about"],
  ["Our team", "/team"],
  ["Events", "/events"],
  ["Activities", "/activities"],
  ["Gallery", "/gallery"],
  ["Achievements", "/achievements"],
  ["Contact", "/contact"],
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isHeroPage = pathname !== "/login" && !pathname.startsWith("/admin");

  useEffect(() => {
    const updateScroll = () => setIsScrolled(window.scrollY > 28);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header className={`site-header${isHeroPage ? " site-header-overlay" : " site-header-static"}${isScrolled ? " site-header-scrolled" : ""}`}>
      <div className="header-inner">
        <Link className="brand brand-pair" href="/" aria-label="CES and CSM home" onClick={() => setMenuOpen(false)}>
          <Image className="brand-logo" src="/brand/ces-logo.png" alt="" width={468} height={127} />
          <span className="brand-pair-divider" aria-hidden="true" />
          <span className="csm-header-crop"><Image src="/brand/csm-wordmark.png" alt="Center for Student Mentorship" width={500} height={500} /></span>
        </Link>
        <button className="mobile-menu-trigger" type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>
          <span></span><span></span>
        </button>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>{label}</Link>)}
        </nav>
        <Link className="header-join" href="/join">Join CES <span aria-hidden="true">↗</span></Link>
      </div>
      {menuOpen && <div className="mobile-drawer-backdrop" onClick={() => setMenuOpen(false)}>
        <nav className="mobile-drawer" id="mobile-navigation" aria-label="Mobile navigation" onClick={(event) => event.stopPropagation()}>
          <div className="mobile-drawer-top"><span>Explore CES</span><button type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation menu">×</button></div>
          {links.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined} onClick={() => setMenuOpen(false)}>{label}<span aria-hidden="true">↗</span></Link>)}
          <Link className="mobile-drawer-join" href="/join" onClick={() => setMenuOpen(false)}>Join the society <span aria-hidden="true">↗</span></Link>
        </nav>
      </div>}
    </header>
  );
}
