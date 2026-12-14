import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { readFile } from "node:fs/promises";

const prisma = new PrismaClient();
const photo = (id) => `https://i.pravatar.cc/480?img=${id}`;
const pageMediaDefaults = JSON.parse(await readFile(new URL("../src/lib/page-media-defaults.json", import.meta.url), "utf8"));

const events = [
  {
    title: "Tinny Tummies", slug: "tinny-tummies", date: new Date("2026-11-21T12:00:00Z"),
    day: "Saturday", venue: "Women Lawn", time: "11:00 AM – 2:00 PM", participantCount: 14,
    maleParticipants: ["Muhammad Ahsan", "Muhammad Misam Tammar", "Syed Qamar Abbas", "Ali Sher", "Wahaj Dar"],
    femaleParticipants: ["Muhammad Ans Amin", "Areeba Manzoor", "Ajwa Jaffar", "Mubarrah", "Alina", "Minahil Shahzadi", "Maria Waheed", "Samavia", "Hoorab Azam"],
    totalBudget: null, totalExpenses: null, remarks: "", category: "CES",
    shortDescription: "A community-minded gathering designed to nurture care, connection, and shared wellbeing.",
    fullDescription: "Tinny Tummies brings students together around a simple idea: small acts of care can create a more welcoming community. The team will coordinate activities and participation at Women Lawn while building practical skills in teamwork and service.\n\nThe event creates space for students to contribute, connect with peers, and learn how thoughtful planning can turn a good intention into a meaningful shared experience.",
    coverImageUrl: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1400&q=85",
    galleryImageUrls: ["https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1400&q=85", "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=85"],
    registrationLink: "#",
  },
  {
    title: "Building Community Confidence by CSM", slug: "building-community-confidence-by-csm", date: new Date("2026-11-30T12:00:00Z"),
    day: "Monday", venue: "Seminar Hall 1", time: "10:30 AM – 12:00 PM", participantCount: 11,
    maleParticipants: ["Muhammad Misam Tammar", "Ali Sher", "Wahaj Dar"],
    femaleParticipants: ["Muhammad Ans Amin", "Areeba Manzoor", "Ajwa Jaffar", "Samavia", "Hoorab Azam", "Saliha Kainat", "Hoorizah Asif", "Sabiha"],
    totalBudget: null, totalExpenses: null, remarks: "", category: "CSM",
    shortDescription: "A CSM-led session focused on confidence, belonging, and stronger community participation.",
    fullDescription: "Building Community Confidence by CSM explores how listening, reflection, and supportive relationships help students participate with greater confidence. The session brings student perspectives together in a focused and welcoming environment.\n\nParticipants will consider practical ways to build trust, contribute ideas, and strengthen the support networks that make a campus community feel connected.",
    coverImageUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85",
    galleryImageUrls: ["https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=85", "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1400&q=85"],
    registrationLink: "#",
  },
  {
    title: "Introductory Breakfast", slug: "introductory-breakfast", date: new Date("2026-12-11T12:00:00Z"),
    day: "Friday", venue: "Faculty Cafeteria", time: "8:00 AM – 9:30 AM", participantCount: 17,
    maleParticipants: ["Muhammad Misam Tammar", "Ali Sher", "Syed Qamar Abbas", "Muhammad Ahsan"],
    femaleParticipants: ["Muhammad Ans Amin", "Samavia", "Sabiha", "Ajwa Jaffar", "Mubarrah", "Alina", "Eman Shahzadi", "Fatima Imran", "Minahil Shahzadi", "Ajjar Khan", "Saliha Kainat", "Hoorab Azam", "Areeba Manzoor"],
    totalBudget: null, totalExpenses: null, remarks: "", category: "CES",
    shortDescription: "An early, welcoming introduction to the people and possibilities behind CES.",
    fullDescription: "The Introductory Breakfast offers a relaxed start to the society experience at the Faculty Cafeteria. Students meet peers, learn about upcoming opportunities, and begin to understand how CES and CSM work together.\n\nThe gathering is designed to be approachable, with clear information, informal conversation, and space for every participant to ask questions and find a meaningful way to contribute.",
    coverImageUrl: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1400&q=85",
    galleryImageUrls: ["https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1400&q=85", "https://images.unsplash.com/photo-1507504031003-b417219a0fde?auto=format&fit=crop&w=1400&q=85"],
    registrationLink: "#",
  },
];

const members = [
  ["Wahaj Dar","President","Executive","242940015","International Relation",true],["Areeba Manzoor","Vice President","Executive","2510109002","BS Clinical Psychology",true],
  ["Muhammad Ahsan","General Secretary","Executive","241370276","BS Computer Science",true],["Amna Manzoor Manzoor","Event Head","Executive","261670047","BS English",true],
  ["Syed Qamar Abbas","Finance Head","Executive","2610191001","BS Data Analytics",true],["Mubarrah","Décor Head","Executive","251460009","BS Food & Nutrition",true],
  ["Muhammad Misam Tammar","Marketing Head","Executive","221940025","International Relation",true],["Ajwa Jaffar","Media Head","Executive","251460025","BS Food & Nutrition",true],
  ["Ayesha Nasir","Graphic Head","Executive","251940011","International Relation",true],["Alina Content Writer","Content Writer Head","Executive","2510109005","BS Clinical Psychology",true],
  ["Ali Sher","Executive Head","Executive","26101920063","BS Mathematics AI",true],["Ajjar Khan","Social Media Content Creator","Executive","26102050030","BS Business analytics",true],
  ["Minahil Shahzadi","Executive Host","Executive","2510109001","BS Clinical Psychology",true],["Maria Waheed","Host","Executive","251940055","International Relation",true],
  ["Ans","Executive","ExecutiveMember",null,null,false],["Hoorab","Executive","ExecutiveMember",null,null,false],["Saliha","Executive","ExecutiveMember",null,null,false],
  ["Aleena","Executive","ExecutiveMember",null,null,false],["Sabeeha","Executive","ExecutiveMember",null,null,false],["Samavia","Executive","ExecutiveMember",null,null,false],
  ["Eman","Executive","ExecutiveMember",null,null,false],["Fatima","Executive","ExecutiveMember",null,null,false],
];

const timetable = [
  ["8:00 – 9:30",
    ["Amna Manzoor","Ans"],["Areeba Manzoor; Minahil Shahzadi; Syed Qamar Abbas; Muhammad Ahsan","Hoorab; Saliha; Aleena; Ans"],["Wahaj Dar; Ajwa Jaffar; Muhammad Ahsan","None"],["Muhammad Misam Tammar; Muhammad Ahsan; Amna Manzoor","Ans"],["Alina","Aleena"],["Mubarrah; Ajjar Khan; Ajwa Jaffar; Muhammad Ahsan","Samavia; Sabeeha; Aleena"]],
  ["9:30 – 11:00",
    ["Muhammad Misam Tammar; Ayesha Nasir; Maria Waheed","Fatima; Eman"],["Minahil Shahzadi; Areeba Manzoor; Muhammad Ahsan; Amna Manzoor","Hoorab; Saliha; Aleena; Ans"],["Areeba Manzoor; Minahil Shahzadi; Mubarrah; Muhammad Misam Tammar; Ajwa Jaffar; Ajjar Khan; Alina; Muhammad Ahsan; Amna Manzoor","Samavia; Sabeeha; Hoorab; Saliha"],["Muhammad Misam Tammar; Muhammad Ahsan","None"],["Areeba Manzoor; Minahil Shahzadi; Ayesha Nasir; Syed Qamar Abbas; Ali Sher; Maria Waheed","Hoorab; Saliha; Fatima; Eman"],["Wahaj Dar; Ayesha Nasir; Syed Qamar Abbas; Maria Waheed; Muhammad Ahsan","Aleena; Eman; Fatima"]],
  ["11:00 – 12:30",
    ["Amna Manzoor","None"],["Muhammad Ahsan; Mubarrah; Ajwa Jaffar; Ajjar Khan; Syed Qamar Abbas; Ali Sher; Alina","Samavia; Sabeeha; Ans"],["Mubarrah; Ayesha Nasir; Alina; Maria Waheed","Aleena; Eman; Fatima"],["Areeba Manzoor; Minahil Shahzadi; Mubarrah; Ajwa Jaffar; Ali Sher","Samavia; Sabeeha; Hoorab; Saliha; Aleena"],["Muhammad Ahsan; Wahaj Dar; Ali Sher; Maria Waheed","None"],["Ayesha Nasir; Ajwa Jaffar; Alina; Maria Waheed; Muhammad Ahsan","Eman; Fatima"]],
  ["12:30 – 2:00",
    ["Muhammad Ahsan; Amna Manzoor; Ali Sher","None"],["Wahaj Dar; Ajwa Jaffar; Maria Waheed","None"],["Areeba Manzoor; Minahil Shahzadi","Hoorab; Saliha"],["Areeba Manzoor; Minahil Shahzadi; Ayesha Nasir; Ajjar Khan; Ali Sher; Maria Waheed","Hoorab; Saliha"],["Wahaj Dar; Areeba Manzoor; Minahil Shahzadi; Muhammad Misam Tammar; Syed Qamar Abbas; Ali Sher","Hoorab; Saliha; Fatima; Eman"],["Wahaj Dar; Ali Sher","Samavia; Sabeeha"]],
  ["2:15 – 3:45",
    ["Wahaj Dar; Muhammad Ahsan; Muhammad Misam Tammar","Ans"],["Wahaj Dar; Muhammad Misam Tammar","Ans"],["Wahaj Dar; Amna Manzoor; Areeba Manzoor; Minahil Shahzadi; Muhammad Misam Tammar; Ayesha Nasir; Muhammad Ahsan","Hoorab; Saliha"],["Areeba Manzoor; Minahil Shahzadi; Mubarrah; Ajwa Jaffar; Syed Qamar Abbas; Alina; Muhammad Ahsan","Samavia; Sabeeha; Hoorab; Saliha"],["Mubarrah; Ajwa Jaffar; Ayesha Nasir; Maria Waheed; Ajjar Khan","Samavia; Sabeeha"],["None","None"]],
  ["3:45 – 5:15",
    ["Wahaj Dar; Ayesha Nasir; Syed Qamar Abbas; Maria Waheed","Fatima; Eman; Ans"],["Syed Qamar Abbas; Alina","Aleena"],["Maria Waheed","Aleena; Eman; Fatima; Ans"],["Areeba Manzoor; Minahil Shahzadi; Mubarrah; Ajwa Jaffar; Alina; Muhammad Ahsan","Samavia; Sabeeha; Hoorab; Saliha; Ans"],["Wahaj Dar; Mubarrah; Muhammad Misam Tammar; Ajwa Jaffar; Alina","Samavia; Sabeeha; Aleena"],["None","None"]],
];
const days = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const canonicalMemberName = (name) => ({
  "Amna Manzoor": "Amna Manzoor Manzoor",
  "Alina": "Alina Content Writer",
}[name] ?? name);
async function main() {
  const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD;
  if (!initialAdminPassword) {
    throw new Error("Set INITIAL_ADMIN_PASSWORD in your local .env before seeding admin accounts.");
  }
  const superAdminPassword = process.env.SUPERADMIN_PASSWORD;
  if (!superAdminPassword || superAdminPassword.length < 11) {
    throw new Error("Set SUPERADMIN_PASSWORD to a password of at least 11 characters before seeding.");
  }
  for (const event of events) await prisma.event.upsert({ where: { slug: event.slug }, update: event, create: event });
  await prisma.member.deleteMany();
  for (const [index, item] of members.entries()) {
    await prisma.member.create({ data: { name: item[0], role: item[1], designation: item[1], group: item[2], rollNumber: item[3] || null, program: item[4] || null, isExecutive: item[5] === true, order: index, photoUrl: photo((index % 70) + 1) } });
  }
  const passwordHash = await hash(initialAdminPassword, 12);
  const superAdminPasswordHash = await hash(superAdminPassword, 12);
  const allPermissions = [
    "timetable.read", "timetable.write", "calendar.read", "calendar.write", "calendar.delete",
    "events.read", "events.write", "events.delete", "team.read", "team.write", "team.delete",
    "gallery.read", "gallery.write", "gallery.delete", "media.read", "media.write", "media.delete", "applications.read",
    "responsibilities.read", "responsibilities.write", "responsibilities.delete",
  ];
  await prisma.user.upsert({
    where: { username: "superadmin" },
    update: { passwordHash: superAdminPasswordHash, role: "SUPER_ADMIN", permissions: allPermissions },
    create: { username: "superadmin", passwordHash: superAdminPasswordHash, role: "SUPER_ADMIN", permissions: allPermissions },
  });
  const defaultFullAccessUsers = new Set(["Muhammad Ahsan", "Hafsa Talib", "Sana"]);
  for (const [username, role] of [["Hafsa Talib","Supervisor"],["Sana","Supervisor"],["Muhammad Ahsan","General Secretary"],["Wahaj Dar","President"],["Areeba Manzoor","Vice President"]]) {
    await prisma.user.upsert({
      where: { username },
      update: { passwordHash, role },
      create: { username, passwordHash, role, permissions: defaultFullAccessUsers.has(username) ? allPermissions : [] },
    });
  }
  await prisma.timetableSlot.deleteMany();
  for (const [timeSlot, ...dayPairs] of timetable) {
    for (let index = 0; index < days.length; index++) {
      const [headsText, execsText] = dayPairs[index];
      const heads = headsText === "None" ? ["None"] : headsText.split(";").map((name) => canonicalMemberName(name.trim()));
      const execs = execsText === "None" ? ["None"] : execsText.split(";").map((name) => canonicalMemberName(name.trim()));
      const allMembers = [...heads, ...execs].filter((name) => name !== "None");
      await prisma.timetableSlot.upsert({ where: { timeSlot_day: { timeSlot, day: days[index] } }, update: { heads, execs, members: allMembers }, create: { timeSlot, day: days[index], heads, execs, members: allMembers } });
    }
  }
  await prisma.responsibility.deleteMany();
  for (const event of await prisma.event.findMany()) {
    await prisma.responsibility.create({ data: { eventId: event.id, memberName: "", roleDuty: "", attendance: "", taskCompleted: "", remarks: "" } });
  }
  const pageMediaInitialized = await prisma.mediaSection.findUnique({
    where: { key: pageMediaDefaults.storySection.key },
    select: { id: true },
  });
  if (!pageMediaInitialized) {
    for (const media of pageMediaDefaults.media) {
      await prisma.media.upsert({ where: { id: media.id }, update: {}, create: media });
    }
    await prisma.mediaSection.create({ data: pageMediaDefaults.storySection });
  }
  console.log("Seed complete.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
