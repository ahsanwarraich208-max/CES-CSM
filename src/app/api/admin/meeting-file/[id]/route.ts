import { NextResponse } from "next/server";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { privateFileResponse } from "@/lib/private-file-response";
import type { MeetingData } from "@/lib/records";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess();
  if (!hasPermission(access, "meetings.read")) return NextResponse.json({ error: "Permission denied." }, { status: 403 });
  const { id } = await params;
  if (!/^[a-f\d]{32}$/i.test(id)) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const file = await prisma.mediaSection.findUnique({ where: { key: `MEETING_FILE_${id}` } });
  if (!file || !/^[a-f\d]{32}$/i.test(file.eyebrow)) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const meeting = await prisma.mediaSection.findUnique({ where: { key: `MEETING_${file.eyebrow}` }, select: { description: true } });
  let linked = false;
  try { const data = JSON.parse(meeting?.description ?? "{}") as MeetingData; linked = Array.isArray(data.files) && data.files.some((item) => item.id === id); } catch { /* Not linked. */ }
  if (!linked || !/^[a-z0-9+/]+=*$/i.test(file.description)) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return privateFileResponse(request, Buffer.from(file.description, "base64"), { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.title)}` });
}
