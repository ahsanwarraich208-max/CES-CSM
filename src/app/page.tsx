import { getGridLayouts } from "@/lib/grid-layouts";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, HandHeart, Sparkles, UsersRound } from "lucide-react";
import { teamMembers, type SocietyEvent } from "@/lib/data";
import { getHomeEvents, getHomeStats } from "@/lib/events";
import { CommunityVideo } from "@/components/community-video";
import { PageMediaGallery } from "@/components/page-media-gallery";
import { ParallaxHero } from "@/components/parallax-hero";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { publicMediaUrl } from "@/lib/public-media-url";
import pageMediaDefaults from "@/lib/page-media-defaults.json";

const pillars = [
  { icon: <UsersRound size={20} />, number: "01", title: "Belonging", text: "Meet people across campus and find a community that makes room for your ideas.", href: "/discover/belonging" },
  { icon: <Sparkles size={20} />, number: "02", title: "Mentorship", text: "Learn with and from one another through thoughtful conversations and shared experience.", href: "/discover/mentorship" },
  { icon: <HandHeart size={20} />, number: "03", title: "Meaningful action", text: "Turn care into practical projects that make a difference in the places we share.", href: "/discover/meaningful-action" },
];

const involvementSteps = [
  { number: "01", title: "Say hello", text: "Meet the people and discover the community." },
  { number: "02", title: "Find your thing", text: "Choose an event, project, or activity that feels right." },
  { number: "03", title: "Make it yours", text: "Bring an idea and help shape what comes next." },
];

function prettyDate(date: string) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${date}T12:00:00`));
}

type HomeMediaItem = {
  id: string;
  title: string;
  description: string;
  url: string;
  posterUrl: string | null;
  type: "IMAGE" | "VIDEO";
  placement: string;
};

function toHomeMediaItem(item: { id: string; title: string; description: string; url: string; posterUrl?: string | null; type: string; placement: string; updatedAt?: Date }): HomeMediaItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    url: publicMediaUrl(item.url, "media", item.id, { field: "url", version: item.updatedAt }),
    posterUrl: item.posterUrl ? publicMediaUrl(item.posterUrl, "media", item.id, { field: "poster", version: item.updatedAt }) : null,
    type: item.type === "VIDEO" ? "VIDEO" : "IMAGE",
    placement: item.placement,
  };
}

function HomeEventCard({ event, upcoming }: { event: SocietyEvent; upcoming: boolean }) {
  return <Link className={`event-card event-card-${event.category.toLowerCase()}`} href={`/events/${event.slug}`} key={event.id}>
    <div className="event-card-image"><Image src={event.coverImageUrl} alt="" fill unoptimized sizes="(max-width: 650px) 100vw, 33vw" /><span className="event-badge">{event.comingSoon ? "COMING SOON" : upcoming ? `${event.category} EVENT` : "RECENT EVENT"}</span></div>
    <div className="event-card-content"><span className="event-date">{prettyDate(event.date)}</span><h3>{event.title}</h3><p>{event.shortDescription}</p><span className="text-link">Explore event <ArrowRight size={13} /></span></div>
  </Link>;
}

export const dynamic = "force-dynamic";

export default async function Home() {
  const databaseReady = isDatabaseConfigured();
  const [homeEvents, currentMembers, stats, homeMedia, savedStorySection] = await Promise.all([
    getHomeEvents(),
    databaseReady
      ? prisma.member.findMany({ take: 5, orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true, name: true, photoUrl: true, updatedAt: true } })
      : Promise.resolve([]),
    getHomeStats(),
    databaseReady
      ? prisma.media.findMany({ where: { category: "HOME" }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] })
      : Promise.resolve([]),
    databaseReady
      ? prisma.mediaSection.findUnique({ where: { key: "HOME_STORIES" } })
      : Promise.resolve(null),
  ]);
  const gridLayouts = await getGridLayouts("GRID_MEDIA_");
  const visibleHomeMedia: HomeMediaItem[] = databaseReady
    ? homeMedia.map(toHomeMediaItem)
    : pageMediaDefaults.media.filter((item) => item.category === "HOME").map(toHomeMediaItem);
  const defaultStorySection = pageMediaDefaults.storySection;
  const storySection = savedStorySection ?? defaultStorySection;
  const heroMedia = visibleHomeMedia.find((item) => item.placement === "HOME_HERO") ?? null;
  const storyClips = visibleHomeMedia
    .filter((item) => item.placement === "HOME_STORIES" && item.type === "VIDEO")
    .map(({ id, title, description, url, posterUrl }) => ({ id, title, description, url, posterUrl }));
  const involvementMedia = visibleHomeMedia.find((item) => item.placement === "HOME_INVOLVEMENT");
  const homeGalleryMedia = visibleHomeMedia.filter((item) => item.placement === "GALLERY");
  const communityMoment = homeGalleryMedia.find((item) => item.type === "IMAGE") ?? (involvementMedia?.type === "IMAGE" ? involvementMedia : null);
  const memberAvatars = currentMembers.length
    ? currentMembers.map((member) => ({ name: member.name, photoUrl: publicMediaUrl(member.photoUrl, "member", member.id, { field: "photoUrl", version: member.updatedAt }) }))
    : teamMembers.slice(0, 5).map((member) => ({ name: member.name, photoUrl: member.photo }));
  return (
    <>
      <ParallaxHero media={heroMedia} />

      <section className="home-stats-lift" aria-label="CES at a glance">
        <div className="container">
          <div className="home-stats-card">
            <div className="home-stats-intro"><span className="eyebrow">A community in motion</span><strong>Small steps.<br />Shared momentum.</strong></div>
            {stats.map((stat) => <div className="home-stat" key={stat.id}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
          </div>
        </div>
      </section>

      <section className="section" id="home-mission">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">A little about us</span><h2>Connection with<br />a purpose.</h2></div>
            <p>CES is a student-led society at GIFT University, working alongside the Center for Student Mentorship to make campus life more connected, thoughtful, and community-minded.</p>
          </div>
          <div className="pillars">
            {pillars.map((pillar) => <article className="pillar-card" key={pillar.number}>
              <span className="pillar-number">{pillar.number}</span><span className="pillar-icon">{pillar.icon}</span>
              <h3>{pillar.title}</h3><p>{pillar.text}</p>
              <Link className="pillar-link" href={pillar.href}>Learn more <ArrowRight size={14} /></Link>
            </article>)}
          </div>
          <div className="involved-links"><Link className="text-link" href="/about">Our story <ArrowRight size={14} /></Link><Link className="text-link" href="/activities">What we do <ArrowRight size={14} /></Link></div>
        </div>
      </section>

      <section className="involvement-steps-section">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">Getting involved is simple</span><h2>Start where you are.</h2></div><p>There is no one way to be part of CES. Choose the next small step that works for you.</p></div>
          <div className="involvement-steps">{involvementSteps.map((step) => <article className="involvement-step" key={step.number}>
            <span className="involvement-step-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div>
          </article>)}</div>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Small team, shared purpose</span><h2>People make<br />the community.</h2></div>
            <p>From the executive team to our general members, CES is shaped by students who bring their own strengths, ideas, and care for one another.</p>
            <Link className="text-link" href="/team">Meet the society <ArrowRight size={14} /></Link>
          </div>
          <div className="home-community-preview">
            <div className="home-avatar-stack" aria-hidden="true">{memberAvatars.map((member) => <Image src={member.photoUrl} alt="" width={54} height={54} unoptimized key={member.name} />)}</div>
            <p><strong>A place for every perspective.</strong><span>Meet the students who bring our society to life.</span></p>
            <Link className="text-link" href="/team">Meet our members <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <CommunityVideo clips={storyClips} section={storySection} />

      {homeGalleryMedia.length > 0 && <section className="section home-page-media">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">From our community</span><h2>Moments at CES.</h2></div><p>Photos and videos shared by our society.</p></div>
          <PageMediaGallery items={homeGalleryMedia.map((item) => ({ ...item, layout: gridLayouts[item.id] }))} />
        </div>
      </section>}

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Make a little time for something good</span><h2>Upcoming events.</h2></div>
            <p>Explore the next CES and CSM gatherings, with recent moments from our community just below.</p>
            <Link className="text-link" href="/events">All events <ArrowRight size={14} /></Link>
          </div>
          <div className="event-grid">
            {homeEvents.upcoming.map((event) => <HomeEventCard event={event} upcoming key={event.id} />)}
          </div>
          {!homeEvents.upcoming.length && <p className="events-empty">No upcoming events are scheduled yet.</p>}
          {homeEvents.recent.length > 0 && <section className="home-recent-events" aria-labelledby="recent-events-heading">
            <div className="section-head"><div><span className="eyebrow">Community moments</span><h2 id="recent-events-heading">Recently held.</h2></div><Link className="text-link" href="/events">Browse the calendar <ArrowRight size={14} /></Link></div>
            <div className="event-grid">{homeEvents.recent.map((event) => <HomeEventCard event={event} upcoming={false} key={event.id} />)}</div>
          </section>}
        </div>
      </section>

      <section className="section section-cream">
        <div className="container involved-layout">
          <div className="involved-image">{involvementMedia?.type === "VIDEO"
            ? <video src={involvementMedia.url} poster={involvementMedia.posterUrl ?? undefined} autoPlay muted loop playsInline aria-hidden="true" />
            : involvementMedia && <Image src={involvementMedia.url} alt={involvementMedia.title} fill unoptimized sizes="(max-width: 650px) 100vw, 50vw" />}</div>
          <div className="involved-copy"><span className="eyebrow">There&apos;s a place for you here</span><h2>Show up as you are. Find your people.</h2><p>You do not need a title, a perfect plan, or previous experience to get involved. Bring your curiosity, meet the team, and discover how your time and ideas can help our community grow.</p>
            <ul className="membership-perks"><li><Check size={15} /> Meet students across departments</li><li><Check size={15} /> Join CES and CSM opportunities</li><li><Check size={15} /> Help shape projects and events</li></ul>
            <div className="involved-links"><Link className="button button-primary" href="/join">Join the community <ArrowUpRight size={15} /></Link><Link className="text-link" href="/contact">Ask us a question <ArrowRight size={14} /></Link></div>
          </div>
        </div>
      </section>

      <section className="shared-campus-section" aria-labelledby="shared-campus-title">
        <div className="container shared-campus-layout">
          <div className="shared-campus-copy">
            <span className="shared-campus-kicker"><span aria-hidden="true" /> CES + CSM / ONE COMMUNITY</span>
            <h2 id="shared-campus-title">Different ways to connect.<br /><em>One place to belong.</em></h2>
            <p>Community Engagement Society brings students together by organising both CES and Center for Student Mentorship events. From a first conversation to a shared project, there is room to take part.</p>
            <div className="shared-campus-paths">
              <div><span>01</span><p><strong>Community Engagement Society</strong><small>Student-led gatherings, service and shared ideas.</small></p></div>
              <div><span>02</span><p><strong>Center for Student Mentorship</strong><small>Mentorship and opportunities to learn together.</small></p></div>
              <div><span>03</span><p><strong>Events across both</strong><small>Discover the people and experiences bringing the community together.</small></p></div>
            </div>
            <div className="shared-campus-links"><Link href="/events">Explore CES &amp; CSM events <ArrowUpRight size={16} /></Link><Link href="/about">Meet the community <ArrowRight size={15} /></Link></div>
          </div>
          <div className="shared-campus-visual">
            {communityMoment ? <Image className="shared-campus-photo" src={communityMoment.url} alt={communityMoment.title || "A moment from our community"} fill unoptimized sizes="(max-width: 800px) 100vw, 45vw" /> : homeEvents.recent[0] ? <Image className="shared-campus-photo" src={homeEvents.recent[0].coverImageUrl} alt={homeEvents.recent[0].title} fill unoptimized sizes="(max-width: 800px) 100vw, 45vw" /> : <div className="shared-campus-visual-fallback" aria-hidden="true"><UsersRound size={66} strokeWidth={1} /></div>}
            <div className="shared-campus-image-shade" />
            <div className="shared-campus-visual-caption"><span>GIFT UNIVERSITY / GUJRANWALA</span><strong>Made meaningful<br />by being together.</strong></div>
            <div className="shared-campus-badge"><span>CES</span><span>+</span><span>CSM</span></div>
          </div>
        </div>
      </section>

      <section className="section home-final-cta">
        <div className="container">
          <div className="cta-panel">
            <span className="home-cta-orbit" aria-hidden="true" />
            <div><span className="eyebrow">Community begins with a hello</span><h2>Ready to make campus feel a little more connected?</h2><p>We’d love to meet you. Take the first step and join CES.</p></div>
            <Link className="button button-primary" href="/join">Join CES <ArrowUpRight size={15} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
