"use server";

import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { resolveStagedFile } from "@/lib/staged-upload";

export async function uploadCalendarReference(formData: FormData) {
  await requirePermission("calendar.write");
  const id = String(formData.get("id") ?? "");
  const fileEntry = formData.get("file");
  const file = fileEntry instanceof File ? await resolveStagedFile(fileEntry) : fileEntry;
  if (!/^[a-f\d]{24}$/i.test(id)) throw new Error("Invalid event.");
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024 || file.name.length > 255) throw new Error("Choose a file up to 5 MB with a name no longer than 255 characters.");
  const key = `CALENDAR_REFERENCE_${id}`;
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  await prisma.$transaction(async (tx) => {
    if (!await tx.internalEvent.findUnique({ where: { id }, select: { id: true } })) throw new Error("The event no longer exists.");
    await tx.mediaSection.upsert({ where: { key }, create: { key, title: file.name, description: data }, update: { title: file.name, description: data } });
  });
  await recordAdminActivity("Upload calendar reference", formData);
  revalidatePath("/admin");
  return { message: "Reference file saved." };
}
