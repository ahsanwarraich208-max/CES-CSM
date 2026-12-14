"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

type EventLink = { ref: string; title: string; date: string; category: string; count: number };
export function ResponsibilityEventList({ events }: { events: EventLink[] }) {
  const [query, setQuery] = useState("");
  const grouped = useMemo(() => {
    const groups = new Map<string, EventLink[]>();
    for (const event of events) { const key = `${event.title.trim().toLocaleLowerCase()}|${event.date}`; const list = groups.get(key) ?? []; list.push(event); groups.set(key, list); }
    return [...groups.values()].filter((group) => group.some((event) => `${event.title} ${event.category} ${event.date}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  }, [events, query]);
  return <div className="responsibility-browser"><div className="responsibility-browser-header"><div><h3>Browse events</h3><p>Events with the same title and date are shown together. Public and internal assignments remain separate.</p></div><label className="field"><span>Search events</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or date" /></label></div><div className="responsibility-event-list">{grouped.map((group) => <article className="responsibility-event-group" key={group[0].ref}><div><strong>{group[0].title}</strong><small>{group[0].date}</small></div><div className="responsibility-event-variants">{group.map((event) => { const [type, id] = event.ref.split(":"); return <Link href={`/admin/responsibilities/${type.toLowerCase()}/${id}`} key={event.ref}><span>{event.category}</span><span>{event.count} {event.count === 1 ? "assignment" : "assignments"}</span><span aria-hidden="true">→</span></Link>; })}</div></article>)}</div>{!grouped.length && <p className="admin-notice">{events.length ? "No events match your search." : "No public or internal events are available yet."}</p>}</div>;
}
