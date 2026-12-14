import "server-only";
import { randomUUID } from "node:crypto";
import { getAdminAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

/** Records metadata only; never store passwords, file contents or application data here. */
export async function recordAdminActivity(action: string, details?: FormData | string) {
  try {
    const access = await getAdminAccess();
    if (!access) return;
    let target = "";
    if (details instanceof FormData) {
      for (const field of ["title", "name", "username", "id", "eventId", "eventRef"]) {
        const value = details.get(field);
        if (typeof value === "string" && value.trim()) { target = value.trim().slice(0, 160); break; }
      }
      const file = Array.from(details.values()).find((value) => value instanceof File && value.size > 0);
      if (file instanceof File) target = `${target}${target ? " | " : ""}File: ${file.name.slice(0, 100)}`;
    } else if (typeof details === "string") target = details.slice(0, 200);
    const key = `AUDIT_${randomUUID()}`;
    await prisma.mediaSection.create({ data: { key, title: action.slice(0, 100), eyebrow: access.username, description: target } });
  } catch (error) {
    // Do not report a successful change as failed if only audit storage is unavailable.
    console.error("Unable to record admin activity", error);
  }
}
