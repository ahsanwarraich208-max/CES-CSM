import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { MAX_STAGED_BYTES } from "@/lib/staged-upload";

export async function POST(request: Request) {
  const access = await getAdminAccess();
  if (!access || (!access.isSuperAdmin && !access.permissions.some((p) => p.endsWith(".write")))) return NextResponse.json({ error: "Permission denied." }, { status: 403 });
  // Same-origin requests only; do not accept cross-site uploads with session cookies.
  const origin = request.headers.get("origin");
  let sameOrigin = false;
  const expectedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try { const parsed = new URL(origin ?? ""); sameOrigin = ["http:", "https:"].includes(parsed.protocol) && parsed.host === expectedHost; } catch { /* Invalid or missing Origin. */ }
  if (!sameOrigin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const form = await request.formData();
  const chunk = form.get("chunk");
  const name = String(form.get("name") ?? "");
  const mime = String(form.get("mime") ?? "");
  const size = Number(form.get("size"));
  const offset = Number(form.get("offset"));
  const token = String(form.get("token") ?? "");
  if (!(chunk instanceof File) || chunk.size < 1 || chunk.size > 1024 * 1024 || !name || name.length > 255 || mime.length > 150 || !Number.isSafeInteger(size) || size < 1 || size > MAX_STAGED_BYTES || !Number.isSafeInteger(offset) || offset < 0 || offset + chunk.size > size || (offset > 0 && !/^[a-f0-9]{32}$/.test(token)) || (offset === 0 && token)) return NextResponse.json({ error: "Invalid file or upload chunk." }, { status: 400 });
  const encoded = Buffer.from(await chunk.arrayBuffer()).toString("base64");
  if (offset === 0) {
    await prisma.mediaSection.deleteMany({ where: { key: { startsWith: "UPLOAD_" }, createdAt: { lt: new Date(Date.now() - 60 * 60 * 1000) } } });
    const active = await prisma.mediaSection.count({ where: { key: { startsWith: "UPLOAD_" }, eyebrow: access.username } });
    if (active >= 16) return NextResponse.json({ error: "Too many temporary uploads. Please try again later." }, { status: 429 });
    const id = randomUUID().replace(/-/g, "");
    const data = { owner: access.username, name, mime, size, chunks: chunk.size === size ? [] : [encoded], received: chunk.size, ...(chunk.size === size ? { data: encoded } : {}) };
    await prisma.mediaSection.create({ data: { key: `UPLOAD_${id}`, eyebrow: access.username, title: "Temporary upload", description: JSON.stringify(data) } });
    return NextResponse.json({ token: id });
  }
  const key = `UPLOAD_${token}`;
  const record = await prisma.mediaSection.findUnique({ where: { key } });
  if (!record || record.eyebrow !== access.username || record.createdAt.getTime() < Date.now() - 60 * 60 * 1000) return NextResponse.json({ error: "Upload expired." }, { status: 400 });
  let data: { owner: string; name: string; mime: string; size: number; chunks: string[]; received: number; data?: string };
  try { data = JSON.parse(record.description); } catch { return NextResponse.json({ error: "Invalid upload." }, { status: 400 }); }
  if (data.owner !== access.username || data.name !== name || data.mime !== mime || data.size !== size || data.received !== offset || !Array.isArray(data.chunks) || data.data) return NextResponse.json({ error: "Invalid upload sequence." }, { status: 400 });
  data.chunks.push(encoded); data.received += chunk.size;
  // Decode individual chunks before joining: each Base64 part can have padding.
  if (data.received === size) { data.data = Buffer.concat(data.chunks.map((part) => Buffer.from(part, "base64"))).toString("base64"); data.chunks = []; }
  await prisma.mediaSection.update({ where: { key }, data: { description: JSON.stringify(data) } });
  return NextResponse.json({ token });
}
