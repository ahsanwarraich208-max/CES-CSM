import "server-only";
import { prisma } from "@/lib/prisma";
import { getAdminAccess } from "@/lib/permissions";

export const STAGED_PREFIX = "CES-STAGED-v1:";
export const MAX_STAGED_BYTES = 8 * 1024 * 1024;

type Staged = { owner: string; name: string; mime: string; size: number; data: string };

/** Resolve a small, owner-bound upload ticket into its original file. */
export async function resolveStagedFile(file: File): Promise<File> {
  if (file.size > 100) return file;
  const marker = await file.text();
  if (!marker.startsWith(STAGED_PREFIX)) return file;
  const token = marker.slice(STAGED_PREFIX.length);
  if (!/^[a-f0-9]{32}$/.test(token)) throw new Error("Invalid upload ticket. Select the file again.");
  const access = await getAdminAccess();
  const record = await prisma.mediaSection.findUnique({ where: { key: `UPLOAD_${token}` } });
  if (!access || !record || record.createdAt.getTime() < Date.now() - 60 * 60 * 1000) throw new Error("The upload expired. Select the file again.");
  let stored: Staged;
  try { stored = JSON.parse(record.description) as Staged; } catch { throw new Error("Invalid upload. Select the file again."); }
  if (stored.owner !== access.username || stored.name !== file.name || stored.mime !== file.type || !Number.isInteger(stored.size) || stored.size < 1 || stored.size > MAX_STAGED_BYTES || !/^[a-z0-9+/]+=*$/i.test(stored.data)) throw new Error("Invalid upload. Select the file again.");
  const bytes = Buffer.from(stored.data, "base64");
  if (bytes.length !== stored.size) throw new Error("The upload is incomplete. Select the file again.");
  const consumed = await prisma.mediaSection.deleteMany({ where: { id: record.id, updatedAt: record.updatedAt } });
  if (consumed.count !== 1) throw new Error("The upload has already been used. Select the file again.");
  return new File([new Uint8Array(bytes)], stored.name, { type: stored.mime });
}
