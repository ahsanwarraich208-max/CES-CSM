"use server";
import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";

export async function reorderItems(kind: "members" | "gallery" | "media", ids: string[], category?: string) {
  await requirePermission(kind === "members" ? "team.write" : kind === "gallery" ? "gallery.write" : "media.write");
  if (!Array.isArray(ids) || ids.length > 1000 || new Set(ids).size !== ids.length || ids.some((id) => !/^[a-f\d]{24}$/i.test(id))) throw new Error("Invalid ordering.");
  if (kind === "media" && !["HOME", "ABOUT", "ACHIEVEMENTS"].includes(category ?? "")) throw new Error("Invalid media category.");
  await prisma.$transaction(async (tx) => {
    const existing = kind === "members" ? await tx.member.findMany({ select: { id: true } }) : kind === "gallery" ? await tx.galleryItem.findMany({ select: { id: true } }) : await tx.media.findMany({ where: { category: category as "HOME" | "ABOUT" | "ACHIEVEMENTS" }, select: { id: true } });
    if (existing.length !== ids.length || existing.some((item) => !ids.includes(item.id))) throw new Error("The list changed. Refresh the page before saving the order.");
    for (const [order, id] of ids.entries()) { if (kind === "members") await tx.member.update({ where: { id }, data: { order } }); else if (kind === "gallery") await tx.galleryItem.update({ where: { id }, data: { order } }); else await tx.media.update({ where: { id }, data: { order } }); }
  }, { timeout: 60000 });
  await recordAdminActivity("Reorder items", `${kind}${category ? `: ${category}` : ""}`);
  for (const path of ["/", "/about", "/achievements", "/gallery", "/team", "/admin"]) revalidatePath(path);
}
export async function saveTeamOrder(groups: string[]) {
  await requirePermission("team.write");
  if (!Array.isArray(groups) || !groups.length || groups.length > 50 || groups.some((name) => typeof name !== "string" || !name.trim() || name.length > 60) || new Set(groups.map((name) => name.toLowerCase())).size !== groups.length) throw new Error("Use unique team names of up to 60 characters.");
  const existing = await prisma.member.findMany({ select: { group: true } });
  const { canonicalTeam } = await import("@/lib/team-groups");
  if (existing.some((member) => !groups.includes(canonicalTeam(member.group)))) throw new Error("All existing member teams must be included.");
  await prisma.mediaSection.upsert({ where: { key: "TEAM_GROUPS" }, create: { key: "TEAM_GROUPS", title: "Team groups", description: JSON.stringify(groups) }, update: { description: JSON.stringify(groups) } });
  await recordAdminActivity("Reorder teams");
  revalidatePath("/team"); revalidatePath("/admin");
}
