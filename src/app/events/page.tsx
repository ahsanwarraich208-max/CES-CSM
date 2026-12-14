import { ExploreNext } from "@/components/explore-next";
import { PageIntro } from "@/components/page-intro";
import { EventsExplorer } from "@/components/events-explorer";
import { getEvents } from "@/lib/events";

export const metadata = { title: "Events" };
export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await getEvents();
  return <>
    <PageIntro eyebrow="Make a little time for something good" title="A calendar made for coming together." description="Find your next way to connect. Explore student-led CES gatherings and programmes led by the Center for Student Mentorship." />
    <section className="section">
      <div className="container">
        <EventsExplorer events={events} />
      </div>
    </section>
    <ExploreNext title="Ideas behind our gatherings." paths={[{ title: "A welcoming event experience", description: "A good event starts before guests arrive and continues after they leave.", href: "/community/event-experience" }, { title: "From student ideas to CES events", description: "Student-led events can begin with a question, a shared interest, or an idea for campus life.", href: "/community/ces-event-ideas" }, { title: "Mentorship and CSM", description: "Mentorship connects learning, encouragement, and the experience of others.", href: "/community/csm-mentorship" }]} />
  </>;
}
