import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, MoveDown } from "lucide-react";
import { TopicFeature } from "@/components/topic-feature";
import { communityTopics } from "@/lib/community-topics";
import { topicDesigns } from "@/lib/topic-designs";

export function generateStaticParams() { return communityTopics.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const topic = communityTopics.find((item) => item.slug === slug); return { title: topic?.title ?? "Community", description: topic?.intro }; }
export default async function CommunityTopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = communityTopics.findIndex((item) => item.slug === slug);
  const topic = communityTopics[index]; const design = topicDesigns[slug]; if (!topic || !design) notFound();
  const Icon = design.icon;
  const groupStart = Math.floor(index / 3) * 3;
  const related = communityTopics.slice(groupStart, groupStart + 3).filter((item) => item.slug !== slug);
  const story = <section className="topic-story"><div className="container topic-story-grid"><div className="topic-story-heading"><span className="topic-overline">The bigger picture</span><h2>{design.heading}</h2><span className="topic-story-line" /></div><div className="topic-story-copy"><p>{topic.why}</p><blockquote>{topic.takeaway}</blockquote></div></div></section>;
  const practice = <section className="topic-method" id="in-practice"><div className="container"><div className="topic-method-heading"><div><span className="topic-overline">Put it into practice</span><h2>{design.practiceTitle}</h2></div><p>{topic.approach}</p></div><div className="topic-method-grid">{topic.practices.map((practice, itemIndex) => <article key={practice}><span className="topic-method-number">0{itemIndex + 1}</span><span className="topic-method-dot" /><h3>{practice}</h3></article>)}</div></div></section>;
  return <div className={`topic-page topic-id-${slug} topic-layout-${design.layout} topic-accent-${design.accent}`}>
    <section className="topic-hero"><div className="topic-hero-image"><Image src={`https://images.unsplash.com/${design.image}?auto=format&fit=crop&w=1800&q=85`} alt="" fill priority unoptimized sizes="100vw" /></div><div className="topic-hero-shade" /><div className="container topic-hero-inner"><div className="topic-hero-copy"><Link href="/" className="topic-hero-back"><ArrowLeft size={15} /> CES community</Link><div className="topic-hero-label"><span /> {design.label}</div><h1>{topic.title}</h1><p>{topic.intro}</p><a className="topic-hero-discover" href="#topic-content">Discover the story <MoveDown size={16} /></a></div><div className="topic-hero-emblem" aria-hidden="true"><span className="topic-emblem-orbit" /><Icon size={42} strokeWidth={1.2} /><small>CES / COMMUNITY</small></div></div><div className="topic-hero-footer"><span>COMMUNITY ENGAGEMENT SOCIETY</span><span>{String(index + 1).padStart(2, "0")} / {communityTopics.length}</span></div></section>
    <div id="topic-content">{["board", "path", "conversation"].includes(design.layout) ? <>{practice}{story}</> : <>{story}{practice}</>}</div>
    <TopicFeature slug={slug} />
    <section className="topic-related"><div className="container"><div className="topic-related-heading"><div><span className="topic-overline">Keep discovering</span><h2>Continue the conversation.</h2></div><p>Explore another perspective on community life.</p></div><div className="topic-related-grid">{related.map((item) => <Link href={`/community/${item.slug}`} key={item.slug}><span>{topicDesigns[item.slug].label}</span><ArrowUpRight size={22} /><h3>{item.title}</h3><p>{item.intro}</p></Link>)}</div></div></section>
    <section className="topic-end"><div className="container topic-end-inner"><div><span className="topic-overline">Have something to share?</span><h2>Let’s make it happen together.</h2><p>Bring your questions, ideas, and perspective to the CES team.</p></div><Link className="button button-primary" href="/contact">Contact CES <ArrowUpRight size={16} /></Link></div></section>
  </div>;
}
