import { getGridLayouts } from "@/lib/grid-layouts";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, HandHeart, Sparkles } from "lucide-react";
import { achievements } from "@/lib/data";
import { PageMediaGallery } from "@/components/page-media-gallery";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { publicMediaUrl } from "@/lib/public-media-url";
import pageMediaDefaults from "@/lib/page-media-defaults.json";

export const metadata = { title: "Achievements & Growth" };
export const dynamic = "force-dynamic";

const milestoneDetails = [
  { label: "The first chapter", icon: <Sparkles size={18} /> },
  { label: "Growing together", icon: <HandHeart size={18} /> },
  { label: "Looking ahead", icon: <Compass size={18} /> },
];

export default async function AchievementsPage() {
  const databaseReady = isDatabaseConfigured();
  const achievementMedia = databaseReady
    ? (await prisma.media.findMany({ where: { category: "ACHIEVEMENTS" }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }))
      .map((item) => ({
        ...item,
        url: publicMediaUrl(item.url, "media", item.id, { field: "url", version: item.updatedAt }),
        posterUrl: item.posterUrl ? publicMediaUrl(item.posterUrl, "media", item.id, { field: "poster", version: item.updatedAt }) : null,
      }))
    : pageMediaDefaults.media.filter((item) => item.category === "ACHIEVEMENTS");
  const heroMedia = achievementMedia.find((item) => item.placement === "ACHIEVEMENTS_HERO");
  const featuredMedia = achievementMedia.find((item) => item.placement === "ACHIEVEMENTS_FEATURED");
  const achievementGallery = achievementMedia.filter((item) => item.placement === "GALLERY");
  const gridLayouts = await getGridLayouts("GRID_MEDIA_");
  return <div className="growth-page">
    <section className="growth-hero">
      {heroMedia?.type === "VIDEO"
        ? <video src={heroMedia.url} poster={heroMedia.posterUrl ?? undefined} autoPlay muted loop playsInline aria-hidden="true" className="growth-hero-image" />
        : heroMedia && <Image src={heroMedia.url} alt={heroMedia.title} fill priority unoptimized sizes="100vw" className="growth-hero-image" />}
      <div className="growth-hero-overlay" />
      <div className="container growth-hero-content">
        <span className="growth-eyebrow"><span /> Our story, still unfolding</span>
        <h1>Progress is<br />something we<br /><em>make together.</em></h1>
        <p>Every new connection, shared idea, and moment of showing up adds to the story of CES. Here are a few early steps in our journey.</p>
        <a className="growth-down-link" href="#milestones">Explore our milestones <ArrowRight size={15} /></a>
      </div>
      <div className="growth-hero-index"><strong>01</strong><span>THE FIRST CHAPTER</span></div>
    </section>

    <section className="growth-summary">
      <div className="container growth-summary-inner">
        <div><span className="eyebrow">The work behind the numbers</span><h2>A community takes shape one step at a time.</h2></div>
        <div className="growth-summary-copy"><p>For CES, progress means making campus feel more welcoming, giving students more ways to take part, and learning how to work better together. We are still at the beginning—and that is something to be excited about.</p><span className="prototype-label">Prototype milestones · Replace with verified society achievements</span></div>
      </div>
      <div className="container growth-metrics">
        <div><strong>30<span>+</span></strong><p>sample member profiles</p></div>
        <div><strong>02</strong><p>event streams, CES + CSM</p></div>
        <div><strong>01</strong><p>shared university community</p></div>
      </div>
    </section>

    <section className="growth-milestones" id="milestones">
      <div className="container">
        <div className="growth-section-heading">
          <div><span className="eyebrow">Small beginnings, shared momentum</span><h2>Our milestones.</h2></div>
          <p>These are sample moments to show how CES’s story can be told. Update the copy with confirmed milestones as the society grows.</p>
        </div>
        <div className="growth-milestone-list">
          {achievements.map((achievement, index) => <article className={`growth-milestone${index === 0 ? " growth-milestone-featured" : ""}`} key={achievement.title}>
            <div className="growth-milestone-marker"><span>{String(index + 1).padStart(2, "0")}</span><i /></div>
            <div className="growth-milestone-card">
              <div className="growth-milestone-meta"><span className="growth-milestone-icon">{milestoneDetails[index]?.icon ?? <Sparkles size={18} />}</span><span>{milestoneDetails[index]?.label ?? "A shared milestone"}</span><time>{achievement.year}</time></div>
              <div className="growth-milestone-copy"><h3>{achievement.title}</h3><p>{achievement.description}</p></div>
              {index === 0 && featuredMedia && <div className="growth-feature-image">{featuredMedia.type === "VIDEO"
                ? <video src={featuredMedia.url} poster={featuredMedia.posterUrl ?? undefined} controls preload="metadata" aria-label={featuredMedia.title} />
                : <Image src={featuredMedia.url} alt={featuredMedia.title} fill unoptimized sizes="(max-width: 700px) 100vw, 55vw" />}</div>}
            </div>
          </article>)}
        </div>
      </div>
    </section>

    {achievementGallery.length > 0 && <section className="section growth-media-section">
      <div className="container">
        <div className="growth-section-heading"><div><span className="eyebrow">Moments behind the milestones</span><h2>Our community in action.</h2></div></div>
        <PageMediaGallery items={achievementGallery.map((item) => ({ ...item, layout: gridLayouts[item.id] }))} />
      </div>
    </section>}

    <section className="growth-next">
      <div className="container growth-next-card">
        <div className="growth-next-mark"><Compass size={24} /></div>
        <div className="growth-next-copy"><span className="eyebrow">What comes next</span><h2>More voices. More ideas. More ways to belong.</h2><p>The next chapter will be written by students who choose to join in. Find an event, meet the team, or bring an idea of your own.</p></div>
        <div className="growth-next-actions"><Link className="button button-primary" href="/join">Be part of it <ArrowUpRight size={15} /></Link><Link className="growth-text-link" href="/events">Explore events <ArrowRight size={14} /></Link></div>
      </div>
    </section>
  </div>;
}
