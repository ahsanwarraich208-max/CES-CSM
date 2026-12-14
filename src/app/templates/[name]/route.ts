import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getAdminAccess, hasPermission, type Permission } from "@/lib/permissions";

const files = new Set(["CES_CSM_Event_Details_2026-27.xlsx", "Event_Record_Template_2026(1) (1).xlsx", "Event_Record_Template_2026.xlsx"]);
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const access = await getAdminAccess();
  const allowed: Permission[] = ["events.read", "calendar.read", "responsibilities.read", "finance.read", "sponsors.read"];
  if (!access || !allowed.some((permission) => hasPermission(access, permission))) return NextResponse.json({ error: "Permission denied." }, { status: 403 });
  const { name } = await params;
  if (!files.has(name)) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), "private", "templates", name));
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return NextResponse.json({ error: "Template unavailable." }, { status: 404 }); }
}
