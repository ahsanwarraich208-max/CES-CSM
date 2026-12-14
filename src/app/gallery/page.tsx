import { getGridLayouts } from "@/lib/grid-layouts";
import { ExploreNext } from "@/components/explore-next";
import { PageIntro } from "@/components/page-intro";
import { GalleryGrid } from "@/components/gallery-grid";
import { getEvents, getGalleryItems } from "@/lib/events";

export const metadata = { title: "Gallery" };

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const [events, galleryItems] = await Promise.all([getEvents(), getGalleryItems()]);
  const gridLayouts = await getGridLayouts("GRID_GALLERY_");
  const eventPhotos = events.flatMap((event) => [
    { src: event.coverImageUrl, title: event.title, description: event.shortDescription, mediaType: "IMAGE" as const },
    ...event.galleryImageUrls.map((src, index) => ({ src, title: `${event.title} · Photo ${index + 1}`, description: event.shortDescription, mediaType: "IMAGE" as const })),
    ...event.mediaUrls.map((src, index) => ({
      src,
      title: `${event.title} · ${src.startsWith("data:video/") || /\.(mp4|webm)(?:$|\?)/i.test(src) ? "Video" : "Photo"} ${index + 1}`,
      description: event.shortDescription,
      mediaType: src.startsWith("data:video/") || /\.(mp4|webm)(?:$|\?)/i.test(src) ? "VIDEO" as const : "IMAGE" as const,
    })),
  ]);
  const cmsPhotos = galleryItems.map((item) => ({
    src: item.mediaUrl,
    layout: gridLayouts[item.id],
    title: item.title,
    description: item.description,
    mediaType: item.mediaType === "VIDEO" ? "VIDEO" as const : "IMAGE" as const,
  }));
  const seen = new Set<string>();
  const photos = [...cmsPhotos, ...eventPhotos].filter((photo) => { if (seen.has(photo.src)) return false; seen.add(photo.src); return true; });

  return <>
    <PageIntro eyebrow="The moments we share" title="A few frames of community." description="Browse moments from student life, shared learning, and the events that bring us closer. Photos uploaded to event pages appear here automatically." />
    <section className="section"><div className="container"><GalleryGrid items={photos} /></div></section>
    <ExploreNext title="The stories behind the images." paths={[{ title: "Telling community stories", description: "Stories help people understand the human connections behind society activities.", href: "/community/community-storytelling" }, { title: "Reflecting on shared moments", description: "Reflection helps a community remember what happened and learn from it.", href: "/community/moments-and-reflection" }, { title: "Respectful event photography", description: "Documenting community life begins with respect for the people in the frame.", href: "/community/respectful-photography" }]} />
  </>;
}
