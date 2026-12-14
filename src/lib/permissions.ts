import "server-only";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/session";

export const permissions = [
  "timetable.read", "timetable.write",
  "calendar.read", "calendar.write", "calendar.delete",
  "events.read", "events.write", "events.delete",
  "team.read", "team.write", "team.delete",
  "gallery.read", "gallery.write", "gallery.delete",
  "media.read", "media.write", "media.delete",
  "applications.read",
  "responsibilities.read", "responsibilities.write", "responsibilities.delete",
  "finance.read", "finance.write", "finance.delete",
  "sponsors.read", "sponsors.write", "sponsors.delete",
  "graphics.read", "graphics.write", "graphics.delete",
  "meetings.read", "meetings.write", "meetings.delete",
  "attendance.read", "attendance.write", "attendance.delete",
] as const;

export type Permission = typeof permissions[number];
export type AdminAccess = { isSuperAdmin: boolean; permissions: Permission[]; username: string };

export async function getAdminAccess(): Promise<AdminAccess | null> {
  if (!isDatabaseConfigured()) return null;
  const session = await getAdminSession();
  if (!session.isAdmin || !session.username) return null;
  const user = await prisma.user.findUnique({
    where: { username: session.username },
    select: { username: true, role: true, permissions: true },
  });
  if (!user) return null;
  const isSuperAdmin = user.username === "superadmin" || user.role === "SUPER_ADMIN";
  return {
    username: user.username,
    isSuperAdmin,
    permissions: user.permissions.filter((permission): permission is Permission =>
      permissions.includes(permission as Permission),
    ),
  };
}

export function hasPermission(access: AdminAccess | null, permission: Permission) {
  if (!access) return false;
  if (access.isSuperAdmin || access.permissions.includes(permission)) return true;
  if (permission.endsWith(".read")) {
    const moduleName = permission.slice(0, -".read".length);
    return access.permissions.includes(`${moduleName}.write` as Permission)
      || access.permissions.includes(`${moduleName}.delete` as Permission);
  }
  return false;
}

export async function requirePermission(permission: Permission) {
  const access = await getAdminAccess();
  if (!access) throw new Error("You must be signed in to manage society records.");
  if (!hasPermission(access, permission)) throw new Error("You do not have permission to perform this action.");
  return access;
}

export async function requireSuperAdmin() {
  const access = await getAdminAccess();
  if (!access) throw new Error("You must be signed in to manage society records.");
  if (!access.isSuperAdmin) throw new Error("Only the Super Admin can manage administrator accounts.");
  return access;
}
