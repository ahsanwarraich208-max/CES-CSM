import "server-only";
import { prisma } from "@/lib/prisma";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { parseMediaLayout } from "@/lib/media-layout";
export async function getGridLayouts(prefix: "GRID_GALLERY_" | "GRID_MEDIA_" | "GRID_MEMBER_") { if (!isDatabaseConfigured()) return {}; const records = await prisma.mediaSection.findMany({ where: { key: { startsWith: prefix } }, select: { key: true, description: true } }); return Object.fromEntries(records.map((record) => [record.key.slice(prefix.length), parseMediaLayout(record.description)])); }
