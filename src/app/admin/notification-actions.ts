"use server";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/permissions";
import { applicationsSeenKey } from "@/lib/application-notifications";
import { prisma } from "@/lib/prisma";

export async function markApplicationsSeen() {
  const access = await requirePermission("applications.read");
  // Use the newest observed submission, so later submissions remain unread.
  const latest = await prisma.submission.findFirst({ where: { type: "MEMBERSHIP" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  const key = applicationsSeenKey(access.username);
  const description = (latest?.createdAt ?? new Date(0)).toISOString();
  await prisma.mediaSection.upsert({ where: { key }, create: { key, title: "Applications seen", description }, update: { description } });
  revalidatePath("/admin");
}
