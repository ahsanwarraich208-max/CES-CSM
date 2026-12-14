import Image from "next/image";
import { EventPhotoGallery } from "@/components/event-photo-gallery";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, Clock3, MapPin } from "lucide-react";
import { RichTextContent } from "@/lib/rich-text";
import { getEventBySlug } from "@/lib/events";

export const dynamic = "force-dynamic";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

export default async function EventDetailPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  return (
    <>
      <section className="event-detail-heading">
        <div className="container">
          <Link className="event-back-link" href="/events">
            <ArrowRight size={14} aria-hidden="true" />
            All events
          </Link>
          <div>
            <span className={`event-detail-category event-detail-category-${event.category.toLowerCase()}`}>{event.category} event</span>
            <h1>{event.title}</h1>
            <div className="event-detail-heading-meta">
              <span><CalendarDays size={16} />{formatDate(event.date)}</span>
              <span><Clock3 size={16} />{event.time || "Time to be announced"}</span>
              <span><MapPin size={16} />{event.venue || "Venue to be announced"}</span>
            </div>
          </div>
        </div>
      </section>
      <div className="event-detail-cover">
        <Image src={event.coverImageUrl} alt={`Photo for ${event.title}`} fill priority unoptimized sizes="100vw" />
      </div>
      <div className="container event-detail-body">
        <article className="event-detail-main">
          <RichTextContent content={event.fullDescription} />
          {(event.galleryImageUrls.length > 0 || event.mediaUrls.length > 0) && (
            <section className="event-detail-gallery-section" aria-label="Event photo gallery">
              <h2>Photo gallery</h2>
              <EventPhotoGallery title={event.title} photos={event.galleryImageUrls} media={event.mediaUrls} />
            </section>
          )}
        </article>
      </div>
    </>
  );
}
