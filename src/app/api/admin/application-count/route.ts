import { NextResponse } from "next/server";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { unreadApplicationCount } from "@/lib/application-notifications";

export const dynamic = "force-dynamic";
export async function GET() {
  const access = await getAdminAccess();
  if (!hasPermission(access, "applications.read") || !access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({ count: await unreadApplicationCount(access.username) }, { headers: { "Cache-Control": "private, no-store" } });
}
