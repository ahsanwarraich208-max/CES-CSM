import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";

const prisma = new PrismaClient();
const defaultStats = [
  { value: "6+", label: "Years of impact", order: 0 },
  { value: "200+", label: "Students reached", order: 1 },
  { value: "30+", label: "Events conducted", order: 2 },
];

async function main() {
  if (await prisma.homeStat.count() === 0) {
    await prisma.homeStat.createMany({ data: defaultStats });
  }

  if (await prisma.galleryItem.count() === 0) {
    const defaults = JSON.parse(await readFile(new URL("../src/lib/gallery-defaults.json", import.meta.url), "utf8"));
    await prisma.galleryItem.createMany({
      data: defaults.map((item, order) => ({
        title: item.title,
        description: item.description,
        mediaUrl: `https://images.unsplash.com/${item.imageId}?auto=format&fit=crop&w=900&q=85`,
        mediaType: "IMAGE",
        order,
      })),
    });
  }

  console.log("Home stats and gallery records are ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
