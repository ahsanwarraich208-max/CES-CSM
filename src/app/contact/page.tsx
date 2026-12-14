import { ExploreNext } from "@/components/explore-next";
import { PageIntro } from "@/components/page-intro";
import { ContactForm } from "@/components/submission-forms";
import { Mail, MapPin } from "lucide-react";
import { InstagramIcon, LinkedInIcon } from "@/components/social-icons";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return <>
    <PageIntro eyebrow="We'd love to hear from you" title="Start a conversation." description="Have a question about joining, want to work with us, or just want to learn more? Drop us a note and we will point you in the right direction." />
    <section className="section">
      <div className="container contact-layout">
        <div className="contact-details">
          <span className="eyebrow">Come say hello</span>
          <h2>Let’s find a way to connect.</h2>
          <p>Follow CES and the Center for Student Mentorship for updates, community stories, and upcoming opportunities.</p>
          <div className="contact-info">
            <div className="contact-info-item"><span className="contact-info-icon"><Mail size={17} /></span><div><span>Email</span><a href="mailto:ces@gift.edu.pk">ces@gift.edu.pk</a></div></div>
            <div className="contact-info-item"><span className="contact-info-icon"><MapPin size={17} /></span><div><span>Find us</span><strong>Center for Student Mentorship<br />GIFT University, Gujranwala</strong></div></div>
          </div>
          <div className="social-links" aria-label="Social networks">
            <a href="https://www.instagram.com/giftuniv.ces" aria-label="CES on Instagram" target="_blank" rel="noreferrer"><InstagramIcon size={17} /></a>
            <a href="https://www.instagram.com/giftunivcsm" aria-label="CSM on Instagram" target="_blank" rel="noreferrer"><InstagramIcon size={17} /></a>
            <a href="https://www.linkedin.com/showcase/giftunivcsm/" aria-label="CSM on LinkedIn" target="_blank" rel="noreferrer"><LinkedInIcon size={17} /></a>
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
    <ExploreNext title="Start a meaningful conversation." paths={[{ title: "Collaborate with CES", description: "Collaboration brings different skills and perspectives to a shared community goal.", href: "/community/collaborate-with-ces" }, { title: "Share an idea with the society", description: "A thoughtful suggestion can open a conversation about what the community needs.", href: "/community/share-an-idea" }, { title: "Questions to ask CES", description: "A good question can help you find the right way to participate.", href: "/community/questions-about-ces" }]} />
  </>;
}
