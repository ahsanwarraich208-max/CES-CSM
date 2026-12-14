import galleryDefaults from "@/lib/gallery-defaults.json";

export type EventCategory = "CES" | "CSM";

export type SocietyEvent = {
  id: string;
  slug: string;
  title: string;
  date: string;
  day: string;
  venue: string;
  time: string;
  participantCount: number;
  maleParticipants: string[];
  femaleParticipants: string[];
  totalBudget: number | null;
  totalExpenses: number | null;
  remarks: string;
  category: EventCategory;
  shortDescription: string;
  fullDescription: string;
  coverImageUrl: string;
  galleryImageUrls: string[];
  speakers: string[];
  mediaUrls: string[];
  comingSoon: boolean;
  registrationLink: string;
};

const image = (id: string, width = 1400) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const demoEvents: SocietyEvent[] = [
  {
    id: "ces-tinny-tummies",
    slug: "tinny-tummies",
    title: "Tinny Tummies",
    date: "2026-11-21",
    day: "Saturday",
    venue: "Women Lawn",
    time: "11:00 AM – 2:00 PM",
    participantCount: 14,
    maleParticipants: ["Muhammad Ahsan", "Muhammad Misam Tammar", "Syed Qamar Abbas", "Ali Sher", "Wahaj Dar"],
    femaleParticipants: ["Muhammad Ans Amin", "Areeba Manzoor", "Ajwa Jaffar", "Mubarrah", "Alina", "Minahil Shahzadi", "Maria Waheed", "Samavia", "Hoorab Azam"],
    totalBudget: null,
    totalExpenses: null,
    remarks: "",
    category: "CES",
    shortDescription: "A community-minded gathering designed to nurture care, connection, and shared wellbeing.",
    fullDescription: "Tinny Tummies brings students together around a simple idea: small acts of care can create a more welcoming community. The team will coordinate activities and participation at Women Lawn while building practical skills in teamwork and service.\n\nThe event creates space for students to contribute, connect with peers, and learn how thoughtful planning can turn a good intention into a meaningful shared experience.",
    coverImageUrl: image("photo-1511632765486-a01980e01a18"),
    galleryImageUrls: [image("photo-1470252649378-9c29740c9fa8"), image("photo-1500530855697-b586d89ba3ee")],
    speakers: [],
    mediaUrls: [],
    comingSoon: false,
    registrationLink: "#",
  },
  {
    id: "csm-building-confidence",
    slug: "building-community-confidence-by-csm",
    title: "Building Community Confidence by CSM",
    date: "2026-11-30",
    day: "Monday",
    venue: "Seminar Hall 1",
    time: "10:30 AM – 12:00 PM",
    participantCount: 11,
    maleParticipants: ["Muhammad Misam Tammar", "Ali Sher", "Wahaj Dar"],
    femaleParticipants: ["Muhammad Ans Amin", "Areeba Manzoor", "Ajwa Jaffar", "Samavia", "Hoorab Azam", "Saliha Kainat", "Hoorizah Asif", "Sabiha"],
    totalBudget: null,
    totalExpenses: null,
    remarks: "",
    category: "CSM",
    shortDescription: "A CSM-led session focused on confidence, belonging, and stronger community participation.",
    fullDescription: "Building Community Confidence by CSM explores how listening, reflection, and supportive relationships help students participate with greater confidence. The session brings student perspectives together in a focused and welcoming environment.\n\nParticipants will consider practical ways to build trust, contribute ideas, and strengthen the support networks that make a campus community feel connected.",
    coverImageUrl: image("photo-1552664730-d307ca884978"),
    galleryImageUrls: [image("photo-1521737711867-e3b97375f902"), image("photo-1528605248644-14dd04022da1")],
    speakers: [],
    mediaUrls: [],
    comingSoon: false,
    registrationLink: "#",
  },
  {
    id: "ces-introductory-breakfast",
    slug: "introductory-breakfast",
    title: "Introductory Breakfast",
    date: "2026-12-11",
    day: "Friday",
    venue: "Faculty Cafeteria",
    time: "8:00 AM – 9:30 AM",
    participantCount: 17,
    maleParticipants: ["Muhammad Misam Tammar", "Ali Sher", "Syed Qamar Abbas", "Muhammad Ahsan"],
    femaleParticipants: ["Muhammad Ans Amin", "Samavia", "Sabiha", "Ajwa Jaffar", "Mubarrah", "Alina", "Eman Shahzadi", "Fatima Imran", "Minahil Shahzadi", "Ajjar Khan", "Saliha Kainat", "Hoorab Azam", "Areeba Manzoor"],
    totalBudget: null,
    totalExpenses: null,
    remarks: "",
    category: "CES",
    shortDescription: "An early, welcoming introduction to the people and possibilities behind CES.",
    fullDescription: "The Introductory Breakfast offers a relaxed start to the society experience at the Faculty Cafeteria. Students meet peers, learn about upcoming opportunities, and begin to understand how CES and CSM work together.\n\nThe gathering is designed to be approachable, with clear information, informal conversation, and space for every participant to ask questions and find a meaningful way to contribute.",
    coverImageUrl: image("photo-1528605248644-14dd04022da1"),
    galleryImageUrls: [image("photo-1529156069898-49953e39b3ac"), image("photo-1507504031003-b417219a0fde")],
    speakers: [],
    mediaUrls: [],
    comingSoon: false,
    registrationLink: "#",
  },
];

export const teamMembers = [
  { name: "Ayesha Anwar Dar", role: "Patron (CES & CSM)", department: "Patron", bio: "" },
  { name: "Hafsa Talib", role: "Supervisor", department: "Supervisors", bio: "" },
  { name: "Sana", role: "Supervisor", department: "Supervisors", bio: "" },
  { name: "Fizza", role: "Supervisor", department: "Supervisors", bio: "" },
  { name: "Wahaj Dar", role: "President", department: "Executive Body", bio: "", rollNumber: "242940015", program: "International Relation" },
  { name: "Areeba Manzoor", role: "Vice President", department: "Executive Body", bio: "", rollNumber: "2510109002", program: "BS Clinical Psychology" },
  { name: "Muhammad Ahsan", role: "General Secretary", department: "Executive Body", bio: "", rollNumber: "241370276", program: "BS Computer Science" },
  { name: "Amna Manzoor Manzoor", role: "Event Head", department: "Executive Body", bio: "", rollNumber: "261670047", program: "BS English" },
  { name: "Syed Qamar Abbas", role: "Finance Head", department: "Executive Body", bio: "", rollNumber: "2610191001", program: "BS Data Analytics" },
  { name: "Mubarrah", role: "Décor Head", department: "Executive Body", bio: "", rollNumber: "251460009", program: "BS Food & Nutrition" },
  { name: "Muhammad Misam Tammar", role: "Marketing Head", department: "Executive Body", bio: "", rollNumber: "221940025", program: "International Relation" },
  { name: "Ajwa Jaffar", role: "Media Head", department: "Executive Body", bio: "", rollNumber: "251460025", program: "BS Food & Nutrition" },
  { name: "Ayesha Nasir", role: "Graphic Head", department: "Executive Body", bio: "", rollNumber: "251940011", program: "International Relation" },
  { name: "Alina Content Writer", role: "Content Writer Head", department: "Executive Body", bio: "", rollNumber: "2510109005", program: "BS Clinical Psychology" },
  { name: "Ali Sher", role: "Executive Head", department: "Executive Body", bio: "", rollNumber: "26101920063", program: "BS Mathematics AI" },
  { name: "Ajjar Khan", role: "Social Media Content Creator", department: "Executive Body", bio: "", rollNumber: "26102050030", program: "BS Business analytics" },
  { name: "Minahil Shahzadi", role: "Executive Host", department: "Executive Body", bio: "", rollNumber: "2510109001", program: "BS Clinical Psychology" },
  { name: "Maria Waheed", role: "Host", department: "Executive Body", bio: "", rollNumber: "251940055", program: "International Relation" },
  { name: "Ans", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Hoorab", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Saliha", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Aleena", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Sabeeha", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Samavia", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Eman", role: "Executive", department: "Executive Members", bio: "" },
  { name: "Fatima", role: "Executive", department: "Executive Members", bio: "" },
].map((member, index) => ({
  ...member,
  photo: `https://i.pravatar.cc/480?img=${(index % 70) + 1}`,
}));

export type TeamMember = {
  name: string;
  role: string;
  department: string;
  bio: string;
  photo: string;
  rollNumber?: string;
  program?: string;
  email?: string;
};

export const galleryImages = galleryDefaults.map((item) => ({
  src: image(item.imageId, 900),
  alt: item.title,
}));
export type GalleryImage = (typeof galleryImages)[number];

export const activities = [
  { slug: "community-projects", number: "01", title: "Community projects", text: "Student-led initiatives that respond to real needs and make our shared spaces stronger." },
  { slug: "mentorship-peer-learning", number: "02", title: "Mentorship & peer learning", text: "Welcoming conversations, practical guidance, and opportunities to learn from one another." },
  { slug: "workshops-skill-building", number: "03", title: "Workshops & skill-building", text: "Hands-on sessions that help students build confidence, collaboration, and leadership skills." },
  { slug: "campus-connection", number: "04", title: "Campus connection", text: "Social gatherings and shared experiences that help people find their community." },
  { slug: "volunteering-outreach", number: "05", title: "Volunteering & outreach", text: "Accessible ways to contribute time, ideas, and care alongside campus and community partners." },
  { slug: "planning-reflection", number: "06", title: "Planning & reflection", text: "Thoughtful team sessions to listen, learn from experience, and plan what comes next." },
];

export const achievements = [
  { year: "2026", title: "A new chapter for student engagement", description: "CES came together as a student-led home for campus connection, mentorship, and community-minded action." },
  { year: "2026", title: "Growing with CSM", description: "The society began building a shared calendar of student-decided events and CSM-supported initiatives." },
  { year: "2027", title: "The next generation of ideas", description: "Our current prototype represents the beginning of a more connected, visible, and welcoming society." },
];

export { image };
