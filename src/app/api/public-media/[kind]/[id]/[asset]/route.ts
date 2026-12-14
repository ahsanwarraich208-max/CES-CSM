import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";

const MAX_CHUNK_BYTES = 2 * 1024 * 1024;
const DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp|gif)|video\/(?:mp4|webm));base64,([a-z0-9+/]+=*)$/i;

function publicMediaResponse(request: Request, bytes: Buffer, mime: string, versioned: boolean) {
  const isVideo = mime.startsWith("video/");
  const cacheControl = isVideo
    ? "private, no-store"
    : versioned
      ? "public, max-age=31536000, immutable"
      : "public, s-maxage=3600, stale-while-revalidate=86400";
  const common: Record<string, string> = {
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
  };
  const range = request.headers.get("range");
  if (!range) {
    return new Response(new Uint8Array(bytes), {
      headers: { ...common, "Content-Length": String(bytes.length) },
    });
  }
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!match) {
    return new Response(null, { status: 416, headers: { ...common, "Content-Range": `bytes */${bytes.length}` } });
  }
  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : start + MAX_CHUNK_BYTES - 1;
  const end = Math.min(requestedEnd, start + MAX_CHUNK_BYTES - 1, bytes.length - 1);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= bytes.length || start > end) {
    return new Response(null, { status: 416, headers: { ...common, "Content-Range": `bytes */${bytes.length}` } });
  }
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
    status: 206,
    headers: {
      ...common,
      "Content-Range": `bytes ${start}-${end}/${bytes.length}`,
      "Content-Length": String(end - start + 1),
    },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string; id: string; asset: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const { kind, id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const url = new URL(request.url);
  const field = url.searchParams.get("field") ?? "";
  const indexParam = url.searchParams.get("index");
  const versioned = Boolean(url.searchParams.get("v"));

  let rawDataUrl: string | null = null;
  if (kind === "media") {
    const item = await prisma.media.findUnique({ where: { id }, select: { url: true, posterUrl: true } });
    if (item) rawDataUrl = field === "poster" ? item.posterUrl : item.url;
  } else if (kind === "gallery") {
    const item = await prisma.galleryItem.findUnique({ where: { id }, select: { mediaUrl: true } });
    if (item) rawDataUrl = item.mediaUrl;
  } else if (kind === "member") {
    const item = await prisma.member.findUnique({ where: { id }, select: { photoUrl: true } });
    if (item) rawDataUrl = item.photoUrl;
  } else if (kind === "event") {
    const item = await prisma.event.findUnique({
      where: { id },
      select: { coverImageUrl: true, galleryImageUrls: true, mediaUrls: true },
    });
    if (item) {
      if (field === "cover" || !field) {
        rawDataUrl = item.coverImageUrl;
      } else if (field === "gallery" || field === "media") {
        const index = Number(indexParam);
        const list = field === "gallery" ? item.galleryImageUrls : item.mediaUrls;
        if (Number.isInteger(index) && index >= 0 && index < list.length) {
          rawDataUrl = list[index];
        }
      }
    }
  } else {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (!rawDataUrl) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const match = DATA_URL_PATTERN.exec(rawDataUrl);
  if (!match) {
    return NextResponse.json({ error: "Media unavailable." }, { status: 404 });
  }
  const mime = match[1].toLowerCase();
  const bytes = Buffer.from(match[2], "base64");
  return publicMediaResponse(request, bytes, mime, versioned);
}
