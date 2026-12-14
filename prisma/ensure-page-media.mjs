import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";

const prisma = new PrismaClient();
const defaults = JSON.parse(await readFile(new URL("../src/lib/page-media-defaults.json", import.meta.url), "utf8"));

async function main() {
  const initialized = await prisma.mediaSection.findUnique({
    where: { key: defaults.storySection.key },
    select: { id: true },
  });
  if (initialized) {
    console.log("Default page-media seed has already been applied; preserving CMS edits and deletions.");
    return;
  }
  for (const media of defaults.media) {
    await prisma.media.upsert({
      where: { id: media.id },
      update: {},
      create: media,
    });
  }
  await prisma.mediaSection.create({ data: defaults.storySection });
  console.log(`Ensured ${defaults.media.length} default page-media records and the home story section.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
