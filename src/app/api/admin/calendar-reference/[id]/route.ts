import { NextResponse } from "next/server";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { privateFileResponse } from "@/lib/private-file-response";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess();
  if (!hasPermission(access, "calendar.read")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [event, file] = await Promise.all([
    prisma.internalEvent.findUnique({ where: { id }, select: { id: true } }),
    prisma.mediaSection.findUnique({ where: { key: `CALENDAR_REFERENCE_${id}` }, select: { title: true, description: true } }),
  ]);
  if (!event || !file?.description) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return privateFileResponse(request, Buffer.from(file.description, "base64"), { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.title)}` });
}
