import { getGridLayouts } from "@/lib/grid-layouts";
import { ExploreNext } from "@/components/explore-next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { PageMediaGallery } from "@/components/page-media-gallery";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { publicMediaUrl } from "@/lib/public-media-url";
import pageMediaDefaults from "@/lib/page-media-defaults.json";

export const metadata = { title: "About CES" };
export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const databaseReady = isDatabaseConfigured();
  const aboutMedia = databaseReady
    ? (await prisma.media.findMany({ where: { category: "ABOUT" }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }))
      .filter((item) => item.placement === "GALLERY")
      .map((item) => ({ ...item, url: publicMediaUrl(item.url, "media", item.id, { field: "url", version: item.updatedAt }) }))
    : pageMediaDefaults.media.filter((item) => item.category === "ABOUT" && item.placement === "GALLERY");
  const gridLayouts = await getGridLayouts("GRID_MEDIA_");
  return <>
    <PageIntro eyebrow="Who we are" title="A society built around showing up." description="The Community Engagement Society is a student-led community at GIFT University, bringing people together through connection, mentorship, and purposeful action." />
    <section className="section">
      <div className="container about-narrative">
        <div className="about-narrative-heading"><span className="eyebrow">Our story</span><h2>More connected, more possible.</h2></div>
        <div className="about-narrative-copy">
          <p>University is about more than what happens in a classroom. It is also the people we meet, the ideas we share, and the ways we help one another feel at home. CES exists to make more room for those moments at GIFT University.</p>
          <p>We are a student-led society working under the Center for Student Mentorship (CSM). Ayesha Anwar Dar serves as Patron, while Hafsa Talib, Sana, and Fizza guide the society as supervisors alongside the elected executive body.</p>
          <blockquote>“Meaningful change begins with listening, grows through collaboration, and lasts when everyone feels invited to take part.”</blockquote>
          <p>Our programme has two complementary streams. CES members shape society events together, choosing activities that reflect their interests and the needs they notice around them. CSM events are guided by the Patron and Center, creating additional opportunities for mentorship, learning, and community-wide engagement.</p>
          <p>Whether you arrive with a plan or simply want to meet people, there is space to participate at your own pace. The work is stronger when everyone feels welcome to listen, contribute, and grow alongside one another.</p>
          <Link className="text-link" href="/team">Meet the people behind CES <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
    <section className="section section-cream">
      <div className="container">
        <div className="section-head"><div><span className="eyebrow">A few moments together</span><h2>Community, in good company.</h2></div><p>From first introductions to shared projects, our society is made in the moments we create together.</p></div>
        {databaseReady
          ? <PageMediaGallery items={aboutMedia.map((item) => ({ ...item, layout: gridLayouts[item.id] }))} className="about-page-media" />
          : <div className="about-photo-grid">
            {aboutMedia.map((photo, index) => <div className="about-photo group" key={photo.id}><Image src={photo.url} alt={photo.title} fill unoptimized sizes="(max-width: 650px) 50vw, 33vw" priority={index < 3} /></div>)}
          </div>}
      </div>
    </section>
    <section className="section">
      <div className="container">
        <div className="section-head"><div><span className="eyebrow">One society, two event streams</span><h2>Room for different ways to grow.</h2></div></div>
        <div className="relationship-grid">
          <article className="relationship-card"><span>Student-led</span><h3>CES society events</h3><p>CES members bring forward ideas, choose activities together, and help deliver gatherings and projects shaped by student interests.</p></article>
          <article className="relationship-card"><span>CSM-supported</span><h3>Center-led events</h3><p>Events led by the CSM Patron and Center create additional opportunities for mentorship, learning, and engagement across the university.</p></article>
        </div>
      </div>
    </section>
    <ExploreNext title="See our purpose in action." paths={[{ title: "An inclusive community", description: "Belonging grows when students can take part without having to fit a single mould.", href: "/community/inclusive-community" }, { title: "The value of peer support", description: "Students can make university feel less unfamiliar by sharing what they have learned.", href: "/community/peer-support" }, { title: "Student-led change", description: "Ideas become useful when students work together on a need they understand.", href: "/community/student-led-change" }]} />
  </>;
}
