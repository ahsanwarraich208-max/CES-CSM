"use client";

import Image from "next/image";
import { Search, UsersRound } from "lucide-react";
import { useState } from "react";
import type { TeamMember } from "@/lib/data";

const filters = ["All members", "Department reps", "Volunteer leads", "Project teams", "Members"] as const;
type MemberFilter = (typeof filters)[number];

function matchesFilter(member: TeamMember, filter: MemberFilter) {
  if (filter === "All members") return true;
  if (filter === "Department reps") return member.role === "Department Representative";
  if (filter === "Volunteer leads") return member.role === "Volunteer Lead";
  if (filter === "Project teams") return member.role !== "Department Representative" && member.role !== "Volunteer Lead" && member.role !== "Member";
  return member.role === "Member";
}

function MemberCard({ member }: { member: TeamMember }) {
  return <article className="team-profile-card">
    <div className="team-profile-image"><Image src={member.photo} alt={`Prototype profile photo for ${member.name}`} width={480} height={480} sizes="(max-width: 650px) 44vw, (max-width: 1000px) 29vw, 22vw" /></div>
    <div className="team-profile-content">
      <span className="team-profile-role">{member.role}</span>
      <h3>{member.name}</h3>
      <p>{member.bio}</p>
    </div>
  </article>;
}

export function TeamDirectory({ members }: { members: TeamMember[] }) {
  const [filter, setFilter] = useState<MemberFilter>("All members");
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const visibleMembers = members.filter((member) => {
    const matchesText = !normalizedQuery || `${member.name} ${member.role} ${member.bio}`.toLowerCase().includes(normalizedQuery);
    return matchesText && matchesFilter(member, filter);
  });

  return <section className="team-directory-section" aria-labelledby="member-directory-title">
    <div className="team-section-heading">
      <div>
        <span className="eyebrow">Good company, close by</span>
        <h2 id="member-directory-title">Meet the community.</h2>
        <p>Every member brings a different perspective. Together, we make space for more ideas, more connection, and more ways to help.</p>
      </div>
      <div className="team-count"><UsersRound size={17} /><span><strong>{members.length}</strong> general members</span></div>
    </div>
    <div className="team-directory-tools">
      <div className="team-filter-list" aria-label="Filter members by role">
        {filters.map((item) => <button key={item} className={`team-filter${filter === item ? " team-filter-active" : ""}`} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
      </div>
      <label className="team-search">
        <Search size={16} aria-hidden="true" />
        <span className="visually-hidden">Search society members</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search members" />
      </label>
    </div>
    <p className="team-results" aria-live="polite">Showing {visibleMembers.length} of {members.length} members</p>
    {visibleMembers.length ? <div className="team-profile-grid">
      {visibleMembers.map((member) => <MemberCard key={member.name} member={member} />)}
    </div> : <div className="team-empty">No members match that search. Try another name or role.</div>}
  </section>;
}
