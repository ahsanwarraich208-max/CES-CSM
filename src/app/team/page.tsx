import type { MediaLayout } from "@/lib/media-layout";
import type { CSSProperties } from "react";
import { getGridLayouts } from "@/lib/grid-layouts";
import { canonicalTeam, getTeams } from "@/lib/team-groups";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, UsersRound } from "lucide-react";
import { image, teamMembers, type TeamMember } from "@/lib/data";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { prisma } from "@/lib/prisma";
import { publicMediaUrl } from "@/lib/public-media-url";

export const metadata = { title: "Our Team" };
export const dynamic = "force-dynamic";

function teamCategory(group: string, role: string) {
  const designation = role.toLowerCase();
  if (group === "Patron") return "Patron";
  if (group === "Supervisor" || group === "Supervisors") return "Supervisors";
  if (group === "LeadingTeam" || /president|vice president|general secretary/.test(designation)) return "Leading Team";
  if (["Executives", "ExecutiveTeam", "ExecutiveMember", "General", "General Members", "Executive Members"].includes(group)) {
    return "Executive Team";
  }
  return "Core Team";
}

export default async function TeamPage() {
  const mongoConfigured = isDatabaseConfigured();
  const databaseMembers = mongoConfigured
    ? await prisma.member.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] })
    : [];
  const gridLayouts = await getGridLayouts("GRID_MEMBER_");
  const databaseRoster = databaseMembers.map((member) => ({
    layout: gridLayouts[member.id],
    name: member.name,
    role: member.designation || member.role,
    department: canonicalTeam(member.group),
    bio: "",
    rollNumber: member.rollNumber ?? undefined,
    program: member.program ?? undefined,
    email: member.email ?? undefined,
    photo: publicMediaUrl(member.photoUrl, "member", member.id, { field: "photoUrl", version: member.updatedAt }),
  }));
  const roster: Array<TeamMember & { layout?: MediaLayout }> = mongoConfigured ? databaseRoster : teamMembers.map((member) => ({
    ...member,
    department: teamCategory(member.department, member.role),
  }));
  const teamConfig = mongoConfigured ? await prisma.mediaSection.findUnique({ where: { key: "TEAM_GROUPS" }, select: { description: true } }) : null;
  const teamOrder = getTeams(teamConfig?.description, roster.map((member) => member.department));
  const patron = roster.filter((member) => member.department === "Patron");
  const supervisors = roster.filter((member) => member.department === "Supervisors");

  return <div className="people-page">
    <section className="people-hero">
      <Image className="people-hero-image" src={image("photo-1521737711867-e3b97375f902")} alt="" fill priority sizes="100vw" />
      <div className="people-hero-shade" />
      <div className="container people-hero-content">
        <div className="people-hero-copy">
          <span className="people-eyebrow"><span /> The people of CES · 2026—27</span>
          <h1>Different paths.<br /><em>One community.</em></h1>
          <p>Meet the students who make CES feel like a place to belong. We bring different ideas, interests, and strengths to one shared purpose: building a more connected community.</p>
          <div className="people-hero-actions">
            <a className="button button-primary" href="#executive-team">Meet the team <ArrowDown size={15} /></a>
            <Link className="people-hero-link" href="/join">Find your place <ArrowUpRight size={15} /></Link>
          </div>
        </div>
        <div className="people-hero-note"><UsersRound size={18} /><span><strong>{roster.length} students</strong><br />one welcoming society</span></div>
      </div>
      <div className="people-hero-foot"><span>Curious minds. Kind people. Shared momentum.</span><span>GIFT University · Community Engagement Society</span></div>
    </section>

    <section className="people-intro">
      <div className="container people-intro-inner">
        <div><span className="eyebrow">Good things are a team effort</span><h2>There is no one way<br />to make a difference.</h2></div>
        <div className="people-intro-copy"><p>Our Patron, Supervisors, Leading Team, Core Team, and Executive Team give CES its direction and bring its ideas into practice.</p><p>Each person serves a clear role in building a more connected student community under the Center for Student Mentorship.</p></div>
      </div>
      <div className="container people-numbers">
        <div><strong>{String(patron.length).padStart(2, "0")}</strong><span>Patron</span></div><div><strong>{String(supervisors.length).padStart(2, "0")}</strong><span>Supervisors</span></div><div><strong>{roster.length}</strong><span>Society members</span></div>
      </div>
    </section>

    <section className="team-leadership-section" id="executive-team">
      <div className="container">
        {teamOrder.map((title) => ({ title, members: roster.filter((member) => member.department === title) })).filter((section) => section.members.length > 0).map((section) => (
          <div className="team-roster-section" key={section.title}>
            <div className="team-section-heading"><div><span className="eyebrow">CES society</span><h2>{section.title}</h2></div><span className="team-count"><UsersRound size={17} /><span><strong>{section.members.length}</strong> members</span></span></div>
            <div className="team-profile-grid">
              {section.members.map((member) => <article className="team-profile-card" key={`${section.title}-${member.name}`} data-shape={member.layout?.shape ?? "portrait"} style={{ "--grid-size": member.layout?.size ?? 5 } as CSSProperties}>
                <div className="team-profile-image"><Image src={member.photo} alt={`Profile photo for ${member.name}`} width={480} height={480} unoptimized sizes="(max-width: 650px) 44vw, (max-width: 1000px) 29vw, 22vw" /></div>
                <div className="team-profile-content">
                  <h3>{member.name}</h3>
                  <span className="team-profile-role">{member.role}</span>
                </div>
              </article>)}
            </div>
          </div>
        ))}
      </div>
    </section>

    <section className="people-join">
      <div className="container people-join-inner">
        <div><span className="eyebrow">Not pictured? There is room for you.</span><h2>Every community starts with one hello.</h2><p>Bring your perspective, meet the team, and find a way to take part that feels right for you.</p></div>
        <Link className="button button-primary" href="/join">Join CES <ArrowUpRight size={15} /></Link>
      </div>
    </section>
  </div>;
}
