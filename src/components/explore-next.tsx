import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type Path = { title: string; description: string; href: string };
export function ExploreNext({ eyebrow = "Keep exploring", title, paths }: { eyebrow?: string; title: string; paths: Path[] }) {
  return <section className="section explore-next" aria-label={title}><div className="container"><div className="section-head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div></div><div className="explore-next-grid">{paths.map((path, index) => <Link className="explore-next-card" href={path.href} key={path.href}><span className="explore-next-number">0{index + 1}</span><ArrowUpRight className="explore-next-arrow" size={21} /><h3>{path.title}</h3><p>{path.description}</p></Link>)}</div></div></section>;
}
