import { demoEvents, galleryImages, type SocietyEvent } from "@/lib/data";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { publicMediaUrl } from "@/lib/public-media-url";

function pakistanToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function toSocietyEvent(event: {
  id: string;
  title: string;
  slug: string;
  date: Date;
  day: string;
  venue: string;
  time: string;
  participantCount: number;
  maleParticipants: string[];
  femaleParticipants: string[];
  totalBudget: number | null;
  totalExpenses: number | null;
  remarks: string | null;
  category: "CES" | "CSM";
  shortDescription: string;
  fullDescription: string;
  coverImageUrl: string;
  galleryImageUrls: string[];
  speakers: string[];
  mediaUrls: string[];
  comingSoon: boolean;
  registrationLink: string;
  updatedAt?: Date;
}): SocietyEvent {
  return {
    ...event,
    date: event.date.toISOString().slice(0, 10),
    remarks: event.remarks ?? "",
    speakers: event.speakers ?? [],
    coverImageUrl: publicMediaUrl(event.coverImageUrl, "event", event.id, { field: "cover", version: event.updatedAt }),
    galleryImageUrls: event.galleryImageUrls.map((url, index) => publicMediaUrl(url, "event", event.id, { field: "gallery", index, version: event.updatedAt })),
    mediaUrls: (event.mediaUrls ?? []).map((url, index) => publicMediaUrl(url, "event", event.id, { field: "media", index, version: event.updatedAt })),
    comingSoon: event.comingSoon ?? false,
  };
}

export async function getEvents(): Promise<SocietyEvent[]> {
  if (!isDatabaseConfigured()) return demoEvents;
  const events = await prisma.event.findMany({ orderBy: { date: "asc" } });
  return events.map(toSocietyEvent);
}

export async function getHomeEvents(): Promise<{ recent: SocietyEvent[]; upcoming: SocietyEvent[] }> {
  const today = pakistanToday();
  if (!isDatabaseConfigured()) {
    return {
      recent: demoEvents.filter((event) => event.date < today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2),
      upcoming: demoEvents.filter((event) => event.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3),
    };
  }

  const startOfToday = new Date(`${today}T00:00:00.000Z`);
  const [recent, upcoming] = await Promise.all([
    prisma.event.findMany({ where: { date: { lt: startOfToday } }, orderBy: { date: "desc" }, take: 2 }),
    prisma.event.findMany({ where: { date: { gte: startOfToday } }, orderBy: { date: "asc" }, take: 3 }),
  ]);
  return { recent: recent.map(toSocietyEvent), upcoming: upcoming.map(toSocietyEvent) };
}

export async function getEventBySlug(slug: string): Promise<SocietyEvent | undefined> {
  if (!isDatabaseConfigured()) return demoEvents.find((event) => event.slug === slug);
  const event = await prisma.event.findUnique({ where: { slug } });
  return event ? toSocietyEvent(event) : undefined;
}

export async function getHomeStats() {
  if (!isDatabaseConfigured()) {
    return [
      { id: "years-impact", value: "6+", label: "Years of impact", order: 0 },
      { id: "students-reached", value: "200+", label: "Students reached", order: 1 },
      { id: "events-conducted", value: "30+", label: "Events conducted", order: 2 },
    ];
  }
  return prisma.homeStat.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
}

export async function getGalleryItems() {
  if (!isDatabaseConfigured()) {
    return galleryImages.map((photo, order) => ({
      id: photo.src,
      title: photo.alt,
      description: "",
      mediaUrl: photo.src,
      mediaType: "IMAGE",
      order,
    }));
  }
  const items = await prisma.galleryItem.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] });
  return items.map((item) => ({
    ...item,
    mediaUrl: publicMediaUrl(item.mediaUrl, "gallery", item.id, { field: "mediaUrl", version: item.updatedAt }),
  }));
}
