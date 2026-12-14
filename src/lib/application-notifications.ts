import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

export function applicationsSeenKey(username: string) {
  return `APPLICATIONS_SEEN_${createHash("sha256").update(username).digest("hex")}`;
}

export async function unreadApplicationCount(username: string) {
  const marker = await prisma.mediaSection.findUnique({ where: { key: applicationsSeenKey(username) }, select: { description: true } });
  const parsed = marker ? new Date(marker.description) : null;
  const since = parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date(0);
  return prisma.submission.count({ where: { type: "MEMBERSHIP", createdAt: { gt: since } } });
}
