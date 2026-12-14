import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const leaders = [
  { name: "Ayesha Anwar Dar", designation: "Patron (CES & CSM)", group: "Patron", order: -4, photoUrl: "https://i.pravatar.cc/480?img=1" },
  { name: "Hafsa Talib", designation: "Supervisor", group: "Supervisor", order: -3, photoUrl: "https://i.pravatar.cc/480?img=2" },
  { name: "Sana", designation: "Supervisor", group: "Supervisor", order: -2, photoUrl: "https://i.pravatar.cc/480?img=3" },
  { name: "Fizza", designation: "Supervisor", group: "Supervisor", order: -1, photoUrl: "https://i.pravatar.cc/480?img=4" },
];

async function main() {
  for (const leader of leaders) {
    const existing = await prisma.member.findFirst({ where: { name: leader.name, group: leader.group } });
    if (existing) continue;
    await prisma.member.create({
      data: {
        ...leader,
        role: leader.designation,
        email: null,
        isExecutive: false,
        rollNumber: null,
        program: null,
      },
    });
  }
  console.log("Team leadership records are ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
