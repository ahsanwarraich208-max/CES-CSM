import Link from "next/link";
import Image from "next/image";
import { InstagramIcon, LinkedInIcon } from "@/components/social-icons";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="footer-brand-ces" href="/" aria-label="CES home">
            <Image src="/brand/ces-logo.png" alt="Community Engagement Society" width={468} height={127} />
          </Link>
          <p>Building community through engagement, mentorship, and action.</p>
          <div className="footer-partner-logos" aria-label="CES and CSM partner logos">
            <span>Alongside</span>
            <span className="csm-footer-crop"><Image src="/brand/csm-wordmark.png" alt="Center for Student Mentorship" width={500} height={500} /></span>
          </div>
          <div className="footer-socials" aria-label="Social networks">
            <a href="https://www.instagram.com/giftuniv.ces" aria-label="CES on Instagram" target="_blank" rel="noreferrer"><InstagramIcon size={16} /></a>
            <a href="https://www.instagram.com/giftunivcsm" aria-label="CSM on Instagram" target="_blank" rel="noreferrer"><InstagramIcon size={16} /></a>
            <a href="https://www.linkedin.com/showcase/giftunivcsm/" aria-label="CSM on LinkedIn" target="_blank" rel="noreferrer"><LinkedInIcon size={16} /></a>
          </div>
        </div>
        <div>
          <span className="footer-label">Explore</span>
          <Link href="/about">About us</Link><Link href="/team">Our team</Link><Link href="/activities">Activities</Link>
        </div>
        <div>
          <span className="footer-label">Get involved</span>
          <Link href="/events">Upcoming events</Link><Link href="/join">Become a member</Link><Link href="/contact">Contact us</Link>
        </div>
        <div>
          <span className="footer-label">Find us</span>
          <span>GIFT University</span><span>Gujranwala, Pakistan</span><a href="mailto:ces@gift.edu.pk">ces@gift.edu.pk</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Community Engagement Society · GIFT University. All rights reserved.</span>
        <Link href="/login">Society admin ↗</Link>
      </div>
    </footer>
  );
}
