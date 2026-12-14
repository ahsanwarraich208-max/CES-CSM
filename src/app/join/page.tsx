import { ExploreNext } from "@/components/explore-next";
import { PageIntro } from "@/components/page-intro";
import { MembershipForm } from "@/components/submission-forms";

export const metadata = { title: "Join CES" };

export default function JoinPage() {
  return <>
    <PageIntro eyebrow="Your people are here" title="Come as you are. Grow together." description="Join a student-led community where you can build friendships, learn from peers, and help shape meaningful campus experiences." />
    <section className="section">
      <div className="container benefits-layout">
        <div>
          <span className="eyebrow">One community, more ways to grow</span>
          <h2 style={{ font: "400 clamp(36px, 4vw, 48px)/1.1 Georgia, serif", margin: "13px 0" }}>Your membership opens a door to CES and CSM.</h2>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>As a CES member, you can take part in the society’s student-led programme and connect with opportunities offered through the Center for Student Mentorship.</p>
          <ul className="benefit-list">
            <li>Meet students from different departments and find your people.</li>
            <li>Join peer mentorship, workshops, socials, and community projects.</li>
            <li>Help shape society activities and bring forward ideas of your own.</li>
            <li>Build practical skills through collaboration and volunteering.</li>
            <li>Stay connected to CSM-supported events and campus opportunities.</li>
          </ul>
          <p className="form-note">Membership details and eligibility are prototype content and should be confirmed by the CES Patron before launch.</p>
        </div>
        <MembershipForm />
      </div>
    </section>
    <ExploreNext title="Explore what participation can mean." paths={[{ title: "Your membership journey", description: "Getting involved starts with learning about the society and finding a role that fits.", href: "/community/membership-journey" }, { title: "What volunteers contribute", description: "Volunteers help turn a shared plan into a welcoming experience.", href: "/community/volunteer-contribution" }, { title: "Skills through service", description: "Community participation offers practical opportunities to learn while contributing.", href: "/community/skills-through-service" }]} />
  </>;
}
