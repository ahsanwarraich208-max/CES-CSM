import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();
const permissions = [
  "timetable.read", "timetable.write", "calendar.read", "calendar.write", "calendar.delete",
  "events.read", "events.write", "events.delete", "team.read", "team.write", "team.delete",
  "gallery.read", "gallery.write", "gallery.delete", "media.read", "media.write", "media.delete", "applications.read",
  "responsibilities.read", "responsibilities.write", "responsibilities.delete",
];

async function main() {
  const password = process.env.SUPERADMIN_PASSWORD;
  if (!password || password.length < 11) {
    throw new Error("Set SUPERADMIN_PASSWORD to a password of at least 11 characters.");
  }
  const passwordHash = await hash(password, 12);
  await prisma.user.upsert({
    where: { username: "superadmin" },
    update: { passwordHash, role: "SUPER_ADMIN", permissions },
    create: { username: "superadmin", passwordHash, role: "SUPER_ADMIN", permissions },
  });
  console.log("Super Admin account ensured.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
