import { ExploreNext } from "@/components/explore-next";
import Link from "next/link";
import { CalendarDays, HandHeart, Lightbulb, MessagesSquare, Sprout, UsersRound } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { activities } from "@/lib/data";

export const metadata = { title: "Activities" };

const activityIcons = [UsersRound, HandHeart, Lightbulb, MessagesSquare, Sprout, CalendarDays];

export default function ActivitiesPage() {
  return <>
    <PageIntro eyebrow="How we spend our time" title="A little less scrolling. A little more doing." description="CES activities are ways to meet people, learn with one another, and contribute to campus life. This is our portfolio—not a dated event calendar." />
    <section className="section">
      <div className="container">
        <div className="section-head"><div><span className="eyebrow">The things we make room for</span><h2>Different ways to take part.</h2></div><p>Our activities can be big or small, planned or spontaneous. What matters is creating a welcoming space where people can contribute meaningfully.</p></div>
        <div className="activity-cards">{activities.map((activity, index) => {
          const Icon = activityIcons[index];
          return <article className="activity-card" key={activity.number}>
            <div className="activity-card-top"><span>{activity.number}</span><span className="activity-card-icon"><Icon size={20} /></span></div>
            <h2>{activity.title}</h2><p>{activity.text}</p>
            <Link href={`/activities/${activity.slug}`} className="activity-card-link">Explore activity <span aria-hidden="true">→</span></Link>
          </article>;
        })}</div>
      </div>
    </section>
    <section className="section section-cream">
      <div className="container cta-panel">
        <div><span className="eyebrow">Curious what is next?</span><h2>Find a way to join in.</h2><p>Our calendar is always growing with ideas from the community.</p></div>
        <Link className="button button-primary" href="/events">Explore events →</Link>
      </div>
    </section>
    <ExploreNext title="Explore the work behind activities." paths={[{ title: "Planning a community project", description: "Turn an idea into a practical plan that people can understand and contribute to.", href: "/community/project-planning" }, { title: "Facilitating conversations", description: "Thoughtful conversations make room for people to learn from one another.", href: "/community/facilitating-conversations" }, { title: "Growing as a student leader", description: "Leadership is a practice of responsibility, communication, and service to a team.", href: "/community/student-leadership" }]} />
  </>;
}
