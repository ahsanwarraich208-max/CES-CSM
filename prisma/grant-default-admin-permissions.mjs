import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const fullAccessUsers = ["superadmin", "Muhammad Ahsan", "Hafsa Talib", "Sana"];
const mediaRestrictedUsers = ["Wahaj Dar", "Areeba Manzoor"];
const allPermissions = [
  "timetable.read", "timetable.write", "calendar.read", "calendar.write", "calendar.delete",
  "events.read", "events.write", "events.delete", "team.read", "team.write", "team.delete",
  "gallery.read", "gallery.write", "gallery.delete", "media.read", "media.write", "media.delete", "applications.read",
  "responsibilities.read", "responsibilities.write", "responsibilities.delete",
  "finance.read", "finance.write", "finance.delete",
  "sponsors.read", "sponsors.write", "sponsors.delete",
  "graphics.read", "graphics.write", "graphics.delete",
];

async function main() {
  const users = await prisma.user.findMany({
    where: { username: { in: [...fullAccessUsers, ...mediaRestrictedUsers] } },
    select: { id: true, username: true, permissions: true },
  });
  const found = new Set(users.map((user) => user.username));
  const missing = [...fullAccessUsers, ...mediaRestrictedUsers].filter((username) => !found.has(username));
  if (missing.length) {
    throw new Error(`Admin account(s) must exist before synchronizing permissions: ${missing.join(", ")}.`);
  }
  for (const user of users) {
    const permissions = fullAccessUsers.includes(user.username)
      ? allPermissions
      : user.permissions.filter((permission) => !permission.startsWith("media."));
    await prisma.user.update({ where: { id: user.id }, data: { permissions } });
  }
  console.log("Granted full module permissions to superadmin, Muhammad Ahsan, Hafsa Talib, and Sana.");
  console.log("Removed page-media permissions from Wahaj Dar and Areeba Manzoor; their other permissions were preserved.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
