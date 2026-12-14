"use server";
import { canonicalTeam, getTeams } from "@/lib/team-groups";


import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { redirect } from "next/navigation";
import type { EventCategory as DatabaseEventCategory, MediaCategory as DatabaseMediaCategory, MediaPlacement as DatabaseMediaPlacement, MediaType as DatabaseMediaType } from "@prisma/client";
import { hash } from "bcryptjs";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireSuperAdmin, permissions as allPermissions } from "@/lib/permissions";
import { resolveStagedFile } from "@/lib/staged-upload";

function value(formData: FormData, key: string) {
  const field = formData.get(key);
  return typeof field === "string" ? field.trim() : "";
}

function readGridLayout(formData: FormData) {
  const shape = value(formData, "gridShape") || "landscape"; const size = Number(value(formData, "gridSize") || "7");
  if (!["square", "circle", "landscape", "portrait"].includes(shape) || !Number.isInteger(size) || size < 1 || size > 20) throw new Error("Choose a valid grid shape and size.");
  return { shape, size };
}

function validateUrl(value: string, field: string, allowEmpty = false) {
  if (!value && allowEmpty) return "";
  if (/^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/]+=*$/i.test(value)) return value;
  if (/^data:video\/(?:mp4|webm);base64,[a-z0-9+/]+=*$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    throw new Error(`${field} must be a valid web URL.`);
  }
  throw new Error(`${field} must use http or https.`);
}

function inferDocumentMime(file: File): string {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  return map[ext] ?? file.type;
}

async function uploadedMedia(formData: FormData, key: string, allowed: RegExp, maxBytes: number, maxImageBytes?: number) {
  const files = formData.getAll(key).filter((entry): entry is File => entry instanceof File && entry.size > 0);
  let totalBytes = 0;
  const results: string[] = [];
  for (const entry of files) {
    const file = await resolveStagedFile(entry);
    const mime = inferDocumentMime(file);
    if (!allowed.test(mime)) throw new Error(`${file.name} has an unsupported file type.`);
    totalBytes += file.size;
    if (maxImageBytes && mime.startsWith("image/") && file.size > maxImageBytes) {
      throw new Error(`${file.name} exceeds the ${(maxImageBytes / (1024 * 1024)).toFixed(0)} MB image size limit.`);
    }
    if (file.size > maxBytes || totalBytes > maxBytes) throw new Error("Uploaded media exceeds the allowed size.");
    const bytes = Buffer.from(await file.arrayBuffer());
    results.push(`data:${mime};base64,${bytes.toString("base64")}`);
  }
  return results;
}

function splitList(value: string) {
  return value.split(/[\r\n,;]+/).map((item) => item.trim()).filter(Boolean);
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function saveEvent(formData: FormData) {
  await requirePermission("events.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI and push the Prisma schema before saving events.");

  const id = value(formData, "id");
  const title = value(formData, "title");
  const date = value(formData, "date");
  const day = value(formData, "day");
  const venue = value(formData, "venue");
  const time = value(formData, "time");
  const participantCount = Number(value(formData, "participantCount") || "0");
  const maleParticipants = value(formData, "maleParticipants").split(/[\r\n,]+/).map((item) => item.trim()).filter(Boolean);
  const femaleParticipants = value(formData, "femaleParticipants").split(/[\r\n,]+/).map((item) => item.trim()).filter(Boolean);
  const totalBudget = value(formData, "totalBudget") ? Number(value(formData, "totalBudget")) : null;
  const totalExpenses = value(formData, "totalExpenses") ? Number(value(formData, "totalExpenses")) : null;
  const remarks = value(formData, "remarks");
  const rawCategory = value(formData, "category");
  const shortDescription = value(formData, "shortDescription");
  const fullDescription = value(formData, "fullDescription");
  const currentEvent = id
    ? await prisma.event.findUnique({ where: { id }, select: { coverImageUrl: true, galleryImageUrls: true, mediaUrls: true } })
    : null;
  if (id && !currentEvent) throw new Error("The event was not found.");
  const [uploadedCover] = await uploadedMedia(formData, "coverUpload", /^image\/(?:jpeg|png|webp|gif)$/i, 2 * 1024 * 1024);
  const coverInput = value(formData, "coverImageUrl");
  const coverImageUrl = uploadedCover || (coverInput ? validateUrl(coverInput, "Cover image URL") : (currentEvent?.coverImageUrl.startsWith("data:") ? currentEvent.coverImageUrl : validateUrl("", "Cover image URL")));
  const rawRegistrationLink = value(formData, "registrationLink") || "#";
  const registrationLink = rawRegistrationLink === "#" ? "#" : validateUrl(rawRegistrationLink, "Registration link");
  const keepGalleryIndexes = new Set(formData.getAll("keepGalleryIndex").map(String));
  const keepMediaIndexes = new Set(formData.getAll("keepMediaIndex").map(String));
  const preservedGallery = currentEvent
    ? currentEvent.galleryImageUrls.filter((url, index) => url.startsWith("data:") && keepGalleryIndexes.has(String(index)))
    : [];
  const preservedMedia = currentEvent
    ? currentEvent.mediaUrls.filter((url, index) => url.startsWith("data:") && keepMediaIndexes.has(String(index)))
    : [];
  const galleryImageUrls = [
    ...preservedGallery,
    ...value(formData, "galleryImageUrls").split(/[\r\n,]+/).map((url) => url.trim()).filter(Boolean).map((url) => validateUrl(url, "Gallery image URL")),
  ];
  const uploadedMediaUrls = await uploadedMedia(formData, "mediaUploads", /^(?:image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm))$/i, 6 * 1024 * 1024, 4 * 1024 * 1024);
  const mediaUrls = [
    ...preservedMedia,
    ...value(formData, "mediaUrls").split(/[\r\n,]+/).map((url) => url.trim()).filter(Boolean).map((url) => validateUrl(url, "Media URL")),
    ...uploadedMediaUrls,
  ];
  const speakers = splitList(value(formData, "speakers"));
  const comingSoon = formData.get("comingSoon") === "on";

  if (!title || !date || (!comingSoon && (!shortDescription || !fullDescription))) throw new Error("Complete all required event fields.");
  if (!Number.isInteger(participantCount) || participantCount < 0) throw new Error("Participant count must be a non-negative whole number.");
  if (totalBudget !== null && (!Number.isFinite(totalBudget) || totalBudget < 0)) throw new Error("Budget must be a non-negative number.");
  if (totalExpenses !== null && (!Number.isFinite(totalExpenses) || totalExpenses < 0)) throw new Error("Expenses must be a non-negative number.");
  if (rawCategory !== "CES" && rawCategory !== "CSM") throw new Error("Choose CES or CSM as the event category.");
  const category: DatabaseEventCategory = rawCategory;
  const eventDate = new Date(`${date}T12:00:00.000Z`);
  if (Number.isNaN(eventDate.getTime())) throw new Error("Choose a valid event date.");
  const slug = slugify(title);
  if (!slug) throw new Error("Event title must contain letters or numbers.");

  const data = { title, date: eventDate, day, venue, time, participantCount, maleParticipants, femaleParticipants, totalBudget, totalExpenses, remarks, category, shortDescription: shortDescription || "More event details will be announced soon.", fullDescription: fullDescription || "This event is coming soon. Check back for further details.", coverImageUrl, galleryImageUrls, speakers, mediaUrls, comingSoon, registrationLink, slug };
  if (id) await prisma.event.update({ where: { id }, data });
  else await prisma.event.create({ data });

  revalidatePath("/events");
  revalidatePath(`/events/${slug}`);
  revalidatePath("/");
  revalidatePath("/gallery");
  await recordAdminActivity("Save Event", formData);
  revalidatePath("/admin");
  redirect("/admin?status=saved");
}

export async function deleteEvent(formData: FormData) {
  await requirePermission("events.delete");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI and push the Prisma schema before deleting events.");
  const id = value(formData, "id");
  if (!id) throw new Error("Event id is required.");
  await prisma.eventResponsibility.deleteMany({ where: { eventType: "PUBLIC", eventId: id } });
  await prisma.event.delete({ where: { id } });
  revalidatePath("/events");
  revalidatePath("/events/[slug]", "page");
  revalidatePath("/");
  revalidatePath("/gallery");
  await recordAdminActivity("Delete Event", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=events&status=deleted");
}

export async function saveMember(formData: FormData) {
  await requirePermission("team.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing members.");
  const id = value(formData, "id");
  const name = value(formData, "name");
  const role = value(formData, "role");
  const designation = value(formData, "designation");
  const email = value(formData, "email");
  const rollNumber = value(formData, "rollNumber");
  const program = value(formData, "program");
  const requestedGroup = value(formData, "group") || "ExecutiveTeam";
  const group = ({
    Supervisor: "Supervisors",
    Executive: "CoreTeam",
    ExecutiveMember: "ExecutiveTeam",
    CoreBody: "CoreTeam",
    Executives: "ExecutiveTeam",
    General: "ExecutiveTeam",
  } as Record<string, string>)[requestedGroup] ?? requestedGroup;
  const [uploadedPhoto] = await uploadedMedia(formData, "photoUpload", /^image\/(?:jpeg|png|webp|gif)$/i, 2 * 1024 * 1024);
  const currentMember = id ? await prisma.member.findUnique({ where: { id }, select: { order: true, photoUrl: true } }) : null;
  if (id && !currentMember) throw new Error("Member not found.");
  const photoInput = value(formData, "photoUrl");
  const photoUrl = uploadedPhoto || (photoInput ? validateUrl(photoInput, "Photo URL") : currentMember?.photoUrl);
  if (!photoUrl) throw new Error("Enter a photo URL or upload a photo.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  const groupConfig = await prisma.mediaSection.findUnique({ where: { key: "TEAM_GROUPS" } });
  const memberGroups = await prisma.member.findMany({ select: { group: true } });
  if (!getTeams(groupConfig?.description, memberGroups.map((member) => member.group)).includes(canonicalTeam(group))) throw new Error("Choose a valid team group.");
  const isExecutive = ["Leading Team", "Core Team", "Executive Team"].includes(canonicalTeam(group));
  if (!name || (!role && !designation)) throw new Error("Member name and designation are required.");
  const resolvedRole = designation || role;
  const last = await prisma.member.aggregate({ _max: { order: true } });
  const order = currentMember?.order ?? ((last._max.order ?? -1) + 1);
  const memberData = { name, role: resolvedRole, designation: resolvedRole, email: email || null, photoUrl, rollNumber: rollNumber || null, program: program || null, group, isExecutive, order };
  const layout = readGridLayout(formData);
  await prisma.$transaction(async (tx) => { const member = id ? await tx.member.update({ where: { id }, data: memberData }) : await tx.member.create({ data: memberData }); await tx.mediaSection.upsert({ where: { key: `GRID_MEMBER_${member.id}` }, create: { key: `GRID_MEMBER_${member.id}`, title: "Member card layout", description: JSON.stringify(layout) }, update: { description: JSON.stringify(layout) } }); });
  revalidatePath("/team");
  revalidatePath("/");
  await recordAdminActivity("Save Member", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=members&status=saved");
}

export async function deleteMember(formData: FormData) {
  await requirePermission("team.delete");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing members.");
  const id = value(formData, "id");
  if (!id) throw new Error("Member id is required.");
  await prisma.member.delete({ where: { id } });
  revalidatePath("/team");
  revalidatePath("/");
  await recordAdminActivity("Delete Member", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=members&status=deleted");
}

export async function saveHomeStat(formData: FormData) {
  await requirePermission("gallery.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing homepage statistics.");
  const id = value(formData, "id");
  const statValue = value(formData, "value");
  const label = value(formData, "label");
  const order = Number(value(formData, "order") || "0");
  if (!statValue || !label) throw new Error("A statistic value and label are required.");
  if (!Number.isInteger(order) || order < 0) throw new Error("Display order must be a non-negative whole number.");
  const data = { value: statValue, label, order };
  if (id) await prisma.homeStat.update({ where: { id }, data });
  else await prisma.homeStat.create({ data });
  revalidatePath("/");
  await recordAdminActivity("Save Home Stat", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=content&status=saved");
}

export async function deleteHomeStat(formData: FormData) {
  await requirePermission("gallery.delete");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing homepage statistics.");
  const id = value(formData, "id");
  if (!id) throw new Error("Statistic id is required.");
  await prisma.homeStat.delete({ where: { id } });
  revalidatePath("/");
  await recordAdminActivity("Delete Home Stat", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=content&status=deleted");
}

export async function saveGalleryItem(formData: FormData) {
  await requirePermission("gallery.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing gallery media.");
  const id = value(formData, "id");
  const title = value(formData, "title");
  const description = value(formData, "description");
  const requestedType = value(formData, "mediaType");
  const order = Number(value(formData, "order") || "0");
  const [uploadedMediaUrl] = await uploadedMedia(formData, "galleryUpload", /^(?:image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm))$/i, 6 * 1024 * 1024, 4 * 1024 * 1024);
  if (!title) throw new Error("A gallery title is required.");
  if (!["IMAGE", "VIDEO"].includes(requestedType)) throw new Error("Choose whether the gallery item is an image or video.");
  if (!Number.isInteger(order) || order < 0) throw new Error("Display order must be a non-negative whole number.");

  let mediaUrl = uploadedMediaUrl;
  if (!mediaUrl) {
    const enteredUrl = value(formData, "mediaUrl");
    if (enteredUrl) mediaUrl = validateUrl(enteredUrl, "Media URL");
    else if (id) {
      const currentItem = await prisma.galleryItem.findUnique({ where: { id }, select: { mediaUrl: true } });
      if (!currentItem) throw new Error("Gallery item was not found.");
      mediaUrl = currentItem.mediaUrl;
    } else {
      throw new Error("Enter a media URL or upload an image or video.");
    }
  }
  const mediaType = uploadedMediaUrl
    ? (uploadedMediaUrl.startsWith("data:video/") ? "VIDEO" : "IMAGE")
    : requestedType;
  const data = { title, description, mediaUrl, mediaType, order };
  const layout = readGridLayout(formData);
  await prisma.$transaction(async (tx) => { const item = id ? await tx.galleryItem.update({ where: { id }, data }) : await tx.galleryItem.create({ data }); await tx.mediaSection.upsert({ where: { key: `GRID_GALLERY_${item.id}` }, create: { key: `GRID_GALLERY_${item.id}`, title: "Gallery layout", description: JSON.stringify(layout) }, update: { description: JSON.stringify(layout) } }); });
  revalidatePath("/gallery");
  await recordAdminActivity("Save Gallery Item", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=content&status=saved");
}

export async function deleteGalleryItem(formData: FormData) {
  await requirePermission("gallery.delete");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing gallery media.");
  const id = value(formData, "id");
  if (!id) throw new Error("Gallery item id is required.");
  await prisma.galleryItem.delete({ where: { id } });
  revalidatePath("/gallery");
  await recordAdminActivity("Delete Gallery Item", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=content&status=deleted");
}

export async function savePageMedia(formData: FormData) {
  await requirePermission("media.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing page media.");
  const id = value(formData, "id");
  const title = value(formData, "title");
  const description = value(formData, "description");
  const rawCategory = value(formData, "category");
  const rawType = value(formData, "mediaType");
  const rawPlacement = value(formData, "placement");
  const order = Number(value(formData, "order") || "0");
  const [uploadedUrl] = await uploadedMedia(formData, "mediaUpload", /^(?:image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm))$/i, 6 * 1024 * 1024, 4 * 1024 * 1024);
  const [uploadedPoster] = await uploadedMedia(formData, "posterUpload", /^image\/(?:jpeg|png|webp|gif)$/i, 2 * 1024 * 1024);
  if (id && !/^[a-f\d]{24}$/i.test(id)) throw new Error("A valid media item id is required.");
  if (!title || title.length > 120) throw new Error("Enter a media title no longer than 120 characters.");
  if (description.length > 500) throw new Error("Media descriptions must be 500 characters or fewer.");
  if (!["HOME", "ABOUT", "ACHIEVEMENTS"].includes(rawCategory)) throw new Error("Choose a valid page media category.");
  if (!["IMAGE", "VIDEO"].includes(rawType)) throw new Error("Choose whether the media is an image or video.");
  if (!Number.isInteger(order) || order < 0) throw new Error("Display order must be a non-negative whole number.");

  const allowedPlacements: Record<string, DatabaseMediaPlacement[]> = {
    HOME: ["GALLERY", "HOME_HERO", "HOME_STORIES", "HOME_INVOLVEMENT"],
    ABOUT: ["GALLERY"],
    ACHIEVEMENTS: ["GALLERY", "ACHIEVEMENTS_HERO", "ACHIEVEMENTS_FEATURED"],
  };
  if (!allowedPlacements[rawCategory]?.includes(rawPlacement as DatabaseMediaPlacement)) {
    throw new Error("Choose a valid placement for this page.");
  }
  if (rawPlacement === "HOME_STORIES" && rawType !== "VIDEO") {
    throw new Error("Home story items must be videos.");
  }

  const current = id
    ? await prisma.media.findUnique({ where: { id }, select: { id: true, url: true, posterUrl: true, category: true } })
    : null;
  if (id && !current) throw new Error("The media item was not found.");
  let url = uploadedUrl;
  if (uploadedUrl) {
    const uploadedType = uploadedUrl.startsWith("data:video/") ? "VIDEO" : "IMAGE";
    if (uploadedType !== rawType) throw new Error("The uploaded file does not match the selected media type.");
  } else {
    const enteredUrl = value(formData, "mediaUrl");
    if (enteredUrl) url = validateUrl(enteredUrl, "Media URL");
    else if (current) url = current.url;
    else throw new Error("Enter a media URL or upload an image or video.");
  }
  const posterInput = value(formData, "posterUrl");
  const removePoster = formData.get("removePoster") === "on";
  const posterUrl = uploadedPoster
    ? uploadedPoster
    : posterInput
      ? validateUrl(posterInput, "Poster image URL")
      : removePoster
        ? null
        : current?.posterUrl ?? null;
  const category = rawCategory as DatabaseMediaCategory;
  const type = rawType as DatabaseMediaType;
  const placement = rawPlacement as DatabaseMediaPlacement;
  const data = { title, description, url, category, type, placement, posterUrl, order };
  const layout = readGridLayout(formData);
  await prisma.$transaction(async (tx) => { const item = id ? await tx.media.update({ where: { id }, data }) : await tx.media.create({ data }); await tx.mediaSection.upsert({ where: { key: `GRID_MEDIA_${item.id}` }, create: { key: `GRID_MEDIA_${item.id}`, title: "Media layout", description: JSON.stringify(layout) }, update: { description: JSON.stringify(layout) } }); });

  const changedCategories = new Set([category, current?.category].filter((item): item is DatabaseMediaCategory => Boolean(item)));
  const paths: Record<DatabaseMediaCategory, string[]> = {
    GALLERY: ["/gallery"],
    HOME: ["/"],
    ABOUT: ["/about"],
    ACHIEVEMENTS: ["/achievements"],
    EVENT: ["/events", "/"],
  };
  for (const path of new Set([...paths[category], "/admin"])) revalidatePath(path);
  const tabs: Record<DatabaseMediaCategory, string> = {
    GALLERY: "content",
    HOME: "home-media",
    ABOUT: "about-media",
    ACHIEVEMENTS: "achievements-media",
    EVENT: "events-media",
  };
  for (const changedCategory of changedCategories) {
    for (const path of paths[changedCategory]) revalidatePath(path);
  }
  await recordAdminActivity("Save Page Media", formData);
  revalidatePath("/admin");
  redirect(`/admin?tab=${tabs[category]}&status=saved`);
}

export async function deletePageMedia(formData: FormData) {
  await requirePermission("media.delete");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing page media.");
  const id = value(formData, "id");
  if (!/^[a-f\d]{24}$/i.test(id)) throw new Error("A valid media item id is required.");
  const media = await prisma.media.findUnique({ where: { id }, select: { category: true } });
  if (!media) throw new Error("The media item was not found.");
  await prisma.media.delete({ where: { id } });
  const paths: Record<DatabaseMediaCategory, string[]> = {
    GALLERY: ["/gallery"],
    HOME: ["/"],
    ABOUT: ["/about"],
    ACHIEVEMENTS: ["/achievements"],
    EVENT: ["/events", "/"],
  };
  for (const path of new Set([...paths[media.category], "/admin"])) revalidatePath(path);
  const tabs: Record<DatabaseMediaCategory, string> = {
    GALLERY: "content",
    HOME: "home-media",
    ABOUT: "about-media",
    ACHIEVEMENTS: "achievements-media",
    EVENT: "events-media",
  };
  await recordAdminActivity("Delete Page Media", formData);
  redirect(`/admin?tab=${tabs[media.category]}&status=deleted`);
}

export async function saveHomeStorySection(formData: FormData) {
  await requirePermission("media.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing home page media.");
  const eyebrow = value(formData, "eyebrow");
  const title = value(formData, "title");
  const description = value(formData, "description");
  if (!eyebrow || eyebrow.length > 80) throw new Error("Enter a section label no longer than 80 characters.");
  if (!title || title.length > 120) throw new Error("Enter a section title no longer than 120 characters.");
  if (description.length > 500) throw new Error("The section description must be 500 characters or fewer.");
  await prisma.mediaSection.upsert({
    where: { key: "HOME_STORIES" },
    update: { eyebrow, title, description },
    create: { key: "HOME_STORIES", eyebrow, title, description },
  });
  revalidatePath("/");
  await recordAdminActivity("Save Home Story Section", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=home-media&status=saved");
}

export async function saveTimetable(formData: FormData) {
  await requirePermission("timetable.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before saving the timetable.");
  const raw = value(formData, "slots");
  let slots: unknown;
  try {
    slots = JSON.parse(raw);
  } catch {
    throw new Error("The timetable data is invalid.");
  }
  const timeSlots = ["8:00 – 9:30", "9:30 – 11:00", "11:00 – 12:30", "12:30 – 2:00", "2:15 – 3:45", "3:45 – 5:15"];
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  if (!Array.isArray(slots) || slots.length !== timeSlots.length * days.length) throw new Error("The timetable must contain all 36 supplied day and time cells.");
  const entries = slots as Array<{ timeSlot?: unknown; day?: unknown; heads?: unknown; execs?: unknown }>;
  const expected = new Set(timeSlots.flatMap((timeSlot) => days.map((day) => `${timeSlot}|${day}`)));
  const normalized = entries.map((slot) => {
    if (typeof slot.timeSlot !== "string" || typeof slot.day !== "string" || !expected.delete(`${slot.timeSlot}|${slot.day}`)) {
      throw new Error("The timetable contains an invalid or repeated time/day cell.");
    }
    const parseNames = (names: unknown) => {
      if (!Array.isArray(names) || names.length > 30 || names.some((name) => typeof name !== "string")) {
        throw new Error("Each timetable role needs a list of up to 30 names.");
      }
      const cleanNames = names.map((name) => name.trim()).filter(Boolean);
      return cleanNames.length ? cleanNames : ["None"];
    };
    const heads = parseNames(slot.heads);
    const execs = parseNames(slot.execs);
    const members = [...heads, ...execs].filter((name) => name !== "None");
    return { timeSlot: slot.timeSlot, day: slot.day, heads, execs, members };
  });
  if (expected.size) throw new Error("The timetable is missing one or more cells.");
  await Promise.all(normalized.map(({ timeSlot, day, ...data }) =>
    prisma.timetableSlot.upsert({
      where: { timeSlot_day: { timeSlot, day } },
      update: data,
      create: { timeSlot, day, ...data },
    }),
  ));
  await recordAdminActivity("Save Timetable", formData);
  revalidatePath("/admin");
  revalidatePath("/timetable");
}

export async function saveEventsSpreadsheet(formData: FormData) {
  await requirePermission("events.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before saving events.");
  let rows: unknown;
  try {
    rows = JSON.parse(value(formData, "rows"));
  } catch {
    throw new Error("The spreadsheet rows are invalid.");
  }
  if (!Array.isArray(rows) || rows.length > 500) throw new Error("Upload a spreadsheet with no more than 500 event rows.");
  for (const [index, raw] of rows.entries()) {
    if (!raw || typeof raw !== "object") throw new Error(`Event row ${index + 1} is invalid.`);
    const row = raw as Record<string, unknown>;
    const title = typeof row.title === "string" ? row.title.trim() : "";
    const date = typeof row.date === "string" ? row.date.trim() : "";
    const rawCategory = row.category;
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Event row ${index + 1} needs a title and YYYY-MM-DD date.`);
    if (rawCategory !== "CES" && rawCategory !== "CSM") throw new Error(`Event row ${index + 1} must use CES or CSM.`);
    const eventDate = new Date(`${date}T12:00:00.000Z`);
    if (Number.isNaN(eventDate.getTime())) throw new Error(`Event row ${index + 1} has an invalid date.`);
    const numberField = (key: string) => {
      const field = row[key];
      if (field === null || field === undefined || field === "") return null;
      const number = Number(field);
      if (!Number.isFinite(number) || number < 0) throw new Error(`Event row ${index + 1} has an invalid ${key}.`);
      if (key === "participantCount" && !Number.isInteger(number)) throw new Error(`Event row ${index + 1} participant count must be a whole number.`);
      return number;
    };
    const slug = slugify(title);
    if (!slug) throw new Error(`Event row ${index + 1} needs a usable title.`);
    if (rows.slice(index + 1).some((other) => other && typeof other === "object" && "title" in other && typeof other.title === "string" && slugify(other.title) === slug)) {
      throw new Error(`The spreadsheet contains duplicate event names that create the same URL: ${title}.`);
    }
    const speakers = Array.isArray(row.speakers) ? row.speakers.filter((item): item is string => typeof item === "string") : typeof row.speakers === "string" ? splitList(row.speakers) : [];
    const data = {
      title,
      slug,
      date: eventDate,
      venue: typeof row.venue === "string" ? row.venue.trim() : "",
      time: typeof row.time === "string" ? row.time.trim() : "",
      category: rawCategory as DatabaseEventCategory,
      participantCount: numberField("participantCount") ?? 0,
      totalBudget: numberField("totalBudget"),
      totalExpenses: numberField("totalExpenses"),
      shortDescription: typeof row.shortDescription === "string" && row.shortDescription.trim() ? row.shortDescription.trim() : "More event details will be announced soon.",
      fullDescription: typeof row.fullDescription === "string" && row.fullDescription.trim() ? row.fullDescription.trim() : "More event details will be announced soon.",
      speakers,
      comingSoon: row.comingSoon === true || row.comingSoon === "true" || row.comingSoon === "Yes",
    };
    const id = typeof row.id === "string" ? row.id : "";
    if (id && !/^[a-f\d]{24}$/i.test(id)) throw new Error(`Event row ${index + 1} has an invalid record ID.`);
    const existing = id ? await prisma.event.findUnique({ where: { id }, select: { id: true } }) : await prisma.event.findUnique({ where: { slug }, select: { id: true } });
    if (existing) await prisma.event.update({ where: { id: existing.id }, data });
    else await prisma.event.create({ data: { ...data, coverImageUrl: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=85" } });
  }
  revalidatePath("/events");
  revalidatePath("/events/[slug]", "page");
  revalidatePath("/");
  revalidatePath("/gallery");
  await recordAdminActivity("Save Events Spreadsheet", formData);
  revalidatePath("/admin");
}

export async function createComingSoonEvent(formData: FormData) {
  await requirePermission("events.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before creating events.");
  const title = value(formData, "title");
  const date = value(formData, "date");
  const category = value(formData, "category");
  if (!title || !date) throw new Error("Event name and date are required.");
  if (category !== "CES" && category !== "CSM") throw new Error("Choose CES or CSM as the event category.");
  const eventDate = new Date(`${date}T12:00:00.000Z`);
  if (Number.isNaN(eventDate.getTime())) throw new Error("Choose a valid event date.");
  const slug = slugify(title);
  if (!slug) throw new Error("Event title must contain letters or numbers.");
  await prisma.event.create({
    data: {
      title,
      slug,
      date: eventDate,
      day: eventDate.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }),
      venue: value(formData, "venue"),
      time: value(formData, "time"),
      category,
      shortDescription: "More details will be announced soon.",
      fullDescription: "This event is coming soon. Check back for further details.",
      coverImageUrl: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=85",
      comingSoon: true,
    },
  });
  revalidatePath("/events");
  revalidatePath("/");
  await recordAdminActivity("Create Coming Soon Event", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=events&status=saved");
}

export async function saveResponsibility(formData: FormData) {
  await requirePermission("responsibilities.write");
  const id = value(formData, "id");
  const eventId = value(formData, "eventId");
  const memberName = value(formData, "memberName");
  const roleDuty = value(formData, "roleDuty");
  const attendance = value(formData, "attendance");
  const taskCompleted = value(formData, "taskCompleted");
  const remarks = value(formData, "remarks");
  if (!eventId) throw new Error("Choose an event.");
  const data = { eventId, memberName, roleDuty, attendance, taskCompleted, remarks };
  if (id) await prisma.responsibility.update({ where: { id }, data });
  else await prisma.responsibility.create({ data });
  await recordAdminActivity("Save Responsibility", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=responsibilities&status=saved");
}

export async function deleteResponsibility(formData: FormData) {
  await requirePermission("responsibilities.delete");
  const id = value(formData, "id");
  if (!id) throw new Error("Responsibility id is required.");
  await prisma.responsibility.delete({ where: { id } });
  await recordAdminActivity("Delete Responsibility", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=responsibilities&status=deleted");
}

export async function saveInternalEvent(formData: FormData) {
  await requirePermission("calendar.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing the Event Calendar.");
  const id = value(formData, "id");
  const title = value(formData, "title");
  const date = value(formData, "date");
  const participantCount = Number(value(formData, "participantCount") || 0);
  const budget = value(formData, "budget") ? Number(value(formData, "budget")) : null;
  const expenses = value(formData, "expenses") ? Number(value(formData, "expenses")) : null;
  const [budgetUpload] = await uploadedMedia(formData, "budgetFile", /^(?:application\/pdf|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|application\/vnd\.ms-excel)$/i, 8 * 1024 * 1024);
  const [expensesUpload] = await uploadedMedia(formData, "expensesFile", /^(?:application\/pdf|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|application\/vnd\.ms-excel)$/i, 8 * 1024 * 1024);
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Event name and a valid date are required.");
  const eventDate = new Date(`${date}T12:00:00.000Z`);
  if (Number.isNaN(eventDate.getTime())) throw new Error("Choose a valid event date.");
  if (!Number.isInteger(participantCount) || participantCount < 0) throw new Error("Participant count must be a non-negative whole number.");
  for (const [label, amount] of [["Budget", budget], ["Expenses", expenses]] as const) {
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) throw new Error(`${label} must be a non-negative number.`);
  }
  const rawCategory = value(formData, "category");
  if (rawCategory !== "CES" && rawCategory !== "CSM") throw new Error("Choose CES or CSM as the category.");
  const calendarColumns = await prisma.eventCalendarColumn.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const customValues = formData.getAll("customValues").map((entry) => {
    if (typeof entry !== "string") throw new Error("Custom calendar values must be text.");
    return entry.trim();
  });
  if (customValues.length !== calendarColumns.length) {
    throw new Error("The calendar columns changed. Refresh the page before saving this event.");
  }
  const current = id ? await prisma.internalEvent.findUnique({ where: { id }, select: { id: true } }) : null;
  if (id && !current) throw new Error("The internal event was not found.");
  const documentFields = (upload: string | undefined, field: "budget" | "expenses") => {
    if (!upload) return {};
    const file = formData.get(field === "budget" ? "budgetFile" : "expensesFile");
    if (!(file instanceof File)) throw new Error(`The uploaded ${field} file could not be read.`);
    const fileType = upload.slice(5, upload.indexOf(";"));
    return field === "budget"
      ? { budgetFileName: file.name, budgetFileType: fileType, budgetFileData: upload }
      : { expensesFileName: file.name, expensesFileType: fileType, expensesFileData: upload };
  };
  const names = (key: string) => splitList(value(formData, key));
  const data = {
    title,
    date: eventDate,
    venue: value(formData, "venue"),
    time: value(formData, "time"),
    category: rawCategory,
    participantCount,
    maleParticipants: names("maleParticipants"),
    femaleParticipants: names("femaleParticipants"),
    budget,
    expenses,
    shortDescription: value(formData, "shortDescription"),
    detailedDescription: value(formData, "detailedDescription"),
    guests: names("guests"),
    customValues,
    executed: formData.get("executed") === "on",
    ...documentFields(budgetUpload, "budget"),
    ...documentFields(expensesUpload, "expenses"),
  };
  if (id) await prisma.internalEvent.update({ where: { id }, data });
  else await prisma.internalEvent.create({ data });
  await recordAdminActivity("Save Internal Event", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=calendar&status=saved");
}

export async function addCalendarColumn(formData: FormData) {
  await requirePermission("calendar.write");
  const title = value(formData, "title");
  if (!title || title.length > 60) throw new Error("Enter a custom column name up to 60 characters.");
  const columns = await prisma.eventCalendarColumn.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] });
  if (columns.some((column) => column.title.toLowerCase() === title.toLowerCase())) {
    throw new Error("A calendar column with that name already exists.");
  }
  await prisma.eventCalendarColumn.create({ data: { title, order: columns.length } });
  const events = await prisma.internalEvent.findMany({ select: { id: true, customValues: true } });
  await Promise.all(events.map((event) => prisma.internalEvent.update({
    where: { id: event.id },
    data: { customValues: [...event.customValues, ""] },
  })));
  await recordAdminActivity("Add Calendar Column", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=calendar&status=saved");
}

export async function deleteCalendarColumn(formData: FormData) {
  await requirePermission("calendar.write");
  const id = value(formData, "id");
  if (!id) throw new Error("Calendar column id is required.");
  const columns = await prisma.eventCalendarColumn.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true, order: true },
  });
  const columnIndex = columns.findIndex((column) => column.id === id);
  if (columnIndex < 0) throw new Error("The calendar column was not found.");
  await prisma.eventCalendarColumn.delete({ where: { id } });
  const remainingColumns = columns.filter((column) => column.id !== id);
  const events = await prisma.internalEvent.findMany({ select: { id: true, customValues: true } });
  await Promise.all(events.map((event) => prisma.internalEvent.update({
    where: { id: event.id },
    data: {
      customValues: remainingColumns.map((_, index) =>
        event.customValues[index < columnIndex ? index : index + 1] ?? "",
      ),
    },
  })));
  await prisma.eventCalendarColumn.updateMany({
    where: { order: { gt: columns[columnIndex].order } },
    data: { order: { decrement: 1 } },
  });
  await recordAdminActivity("Delete Calendar Column", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=calendar&status=deleted");
}

export async function deleteInternalEvent(formData: FormData) {
  await requirePermission("calendar.delete");
  const id = value(formData, "id");
  if (!id) throw new Error("Event id is required.");
  if (await prisma.eventResponsibility.count({ where: { eventType: "INTERNAL", eventId: id } })) await requirePermission("responsibilities.delete");
  await prisma.$transaction(async (tx) => {
    await tx.internalEvent.delete({ where: { id } });
    await tx.eventResponsibility.deleteMany({ where: { eventType: "INTERNAL", eventId: id } });
    await tx.mediaSection.deleteMany({ where: { key: `CALENDAR_REFERENCE_${id}` } });
  });
  await recordAdminActivity("Delete Internal Event", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=calendar&status=deleted");
}

export async function saveEventResponsibility(formData: FormData) {
  await requirePermission("responsibilities.write");
  if (!isDatabaseConfigured()) throw new Error("Set MONGODB_URI before managing responsibilities.");
  const id = value(formData, "id");
  if (id && !/^[a-f\d]{24}$/i.test(id)) throw new Error("A valid responsibility id is required.");
  const eventReference = value(formData, "eventRef");
  const memberId = value(formData, "memberId");
  const duty = value(formData, "duty");
  const fileEntry = formData.get("responsibilityFile");
  const file = fileEntry instanceof File ? await resolveStagedFile(fileEntry) : fileEntry;
  if (!eventReference) throw new Error("Choose an event.");
  if (!/^(PUBLIC|INTERNAL):[a-f\d]{24}$/i.test(eventReference)) throw new Error("Choose a valid event.");
  const [source, eventId] = eventReference.split(":");
  const eventType = source === "PUBLIC" ? "PUBLIC" : "INTERNAL";
  const event = eventType === "PUBLIC"
    ? await prisma.event.findUnique({ where: { id: eventId }, select: { title: true } })
    : await prisma.internalEvent.findUnique({ where: { id: eventId }, select: { title: true } });
  if (!event) throw new Error("The selected event was not found.");
  if (file instanceof File && file.size > 0) {
    const fileMime = inferDocumentMime(file);
    if (!/^(?:application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|application\/vnd\.ms-excel|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet)$/i.test(fileMime)) {
      throw new Error("Upload a PDF, Word, or Excel file.");
    }
    if (file.size > 8 * 1024 * 1024) throw new Error("The responsibility document must be no larger than 8 MB.");
    const fileData = `data:${fileMime};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
    const fileFields = { eventType, eventId, eventTitle: event.title, fileName: file.name, fileType: fileMime, fileData, hasFile: true };
    await prisma.eventResponsibility.deleteMany({ where: { eventType, eventId, hasFile: true } });
    await prisma.eventResponsibility.create({ data: fileFields });
    await recordAdminActivity("Save Event Responsibility", formData);
    revalidatePath("/admin");
    redirect("/admin?tab=responsibilities&status=saved");
  }
  if (!memberId || !duty) throw new Error("Choose a member and enter the assigned responsibility.");
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { name: true, rollNumber: true, program: true, designation: true, role: true },
  });
  if (!member) throw new Error("The selected team member was not found.");
  const assignment = {
    eventType,
    eventId,
    eventTitle: event.title,
    memberId,
    memberName: member.name,
    department: member.program ?? "",
    rollNumber: member.rollNumber ?? "",
    designation: member.designation || member.role,
    duty,
    hasFile: false,
  };
  if (id) {
    const current = await prisma.eventResponsibility.findUnique({ where: { id }, select: { hasFile: true } });
    if (!current || current.hasFile) throw new Error("The manual responsibility was not found.");
    await prisma.eventResponsibility.update({ where: { id }, data: assignment });
  } else {
    await prisma.eventResponsibility.create({ data: assignment });
  }
  await recordAdminActivity("Save Event Responsibility", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=responsibilities&status=saved");
}

export async function deleteEventResponsibility(formData: FormData) {
  await requirePermission("responsibilities.delete");
  const id = value(formData, "id");
  if (!/^[a-f\d]{24}$/i.test(id)) throw new Error("A valid responsibility id is required.");
  const { count } = await prisma.eventResponsibility.deleteMany({ where: { id } });
  await recordAdminActivity("Delete Event Responsibility", formData);
  revalidatePath("/admin");
  redirect(`/admin?tab=responsibilities&status=${count ? "deleted" : "not-found"}`);
}

export async function saveAdminAccount(formData: FormData) {
  const currentAdmin = await requireSuperAdmin();
  const id = value(formData, "id");
  const username = value(formData, "username");
  const password = value(formData, "password");
  const selectedPermissions = formData.getAll("permissions").filter((entry): entry is string => typeof entry === "string");
  const allowedPermissions = new Set<string>(allPermissions);
  if (!/^[a-zA-Z0-9._ -]{3,40}$/.test(username) || username.toLowerCase() === "superadmin") {
    throw new Error("Use a 3–40 character username; the superadmin username is reserved.");
  }
  if (selectedPermissions.some((permission) => !allowedPermissions.has(permission))) throw new Error("The selected permissions are invalid.");
  if (password && password.length < 12) throw new Error("Admin passwords must be at least 12 characters.");
  if (!id && !password) throw new Error("A password is required for a new admin account.");
  const existing = id ? await prisma.user.findUnique({ where: { id }, select: { id: true, username: true, role: true } }) : null;
  if (id && (!existing || existing.username === "superadmin" || existing.role === "SUPER_ADMIN")) {
    throw new Error("The Super Admin account cannot be edited here.");
  }
  if (existing && existing.username !== username && await prisma.user.findUnique({ where: { username }, select: { id: true } })) {
    throw new Error("That username is already in use.");
  }
  if (!existing && await prisma.user.findUnique({ where: { username }, select: { id: true } })) {
    throw new Error("That username is already in use.");
  }
  const permissions = [...new Set(selectedPermissions)];
  if (id) {
    await prisma.user.update({
      where: { id },
      data: { username, permissions, ...(password ? { passwordHash: await hash(password, 12) } : {}) },
    });
  } else {
    await prisma.user.create({ data: { username, role: "ADMIN", permissions, passwordHash: await hash(password, 12) } });
  }
  await recordAdminActivity("Save Admin Account", formData);
  revalidatePath("/admin");
  redirect(`/admin?tab=admins&status=saved&by=${encodeURIComponent(currentAdmin.username)}`);
}

export async function deleteAdminAccount(formData: FormData) {
  const currentAdmin = await requireSuperAdmin();
  const id = value(formData, "id");
  if (!id) throw new Error("Admin account id is required.");
  const target = await prisma.user.findUnique({ where: { id }, select: { username: true, role: true } });
  if (!target || target.username === "superadmin" || target.role === "SUPER_ADMIN" || target.username === currentAdmin.username) {
    throw new Error("That admin account cannot be deleted.");
  }
  await prisma.user.delete({ where: { id } });
  await recordAdminActivity("Delete Admin Account", formData);
  revalidatePath("/admin");
  redirect("/admin?tab=admins&status=deleted");
}

export async function changeSuperAdminPassword(formData: FormData) {
  const access = await requireSuperAdmin();
  const password = value(formData, "password");
  const confirmation = value(formData, "confirmation");
  if (password.length < 12) throw new Error("The password must be at least 12 characters.");
  if (password !== confirmation) throw new Error("The passwords do not match.");
  await prisma.user.update({ where: { username: access.username }, data: { passwordHash: await hash(password, 12) } });
  await recordAdminActivity("Changed Super Admin password");
  revalidatePath("/admin");
  redirect("/admin?tab=admins&status=saved");
}
