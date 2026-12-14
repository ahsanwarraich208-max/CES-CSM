"use client";

import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  Clock3,
  Grid2X2,
  List,
  MapPin,
  Search,
} from "lucide-react";
import { useState } from "react";
import type { SocietyEvent } from "@/lib/data";

type CategoryFilter = "ALL" | "CES" | "CSM";
type EventView = "grid" | "list";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

export function EventsExplorer({ events }: { events: SocietyEvent[] }) {
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [query, setQuery] = useState("");
  const [venue, setVenue] = useState("ALL");
  const [date, setDate] = useState("");
  const [view, setView] = useState<EventView>("grid");
  const venues = Array.from(new Set(events.map((event) => event.venue).filter(Boolean))).sort();
  const normalizedQuery = query.trim().toLowerCase();
  const visibleEvents = events.filter((event) => {
    const matchesCategory = category === "ALL" || event.category === category;
    const matchesVenue = venue === "ALL" || event.venue === venue;
    const matchesDate = !date || event.date === date;
    const matchesQuery =
      !normalizedQuery ||
      `${event.title} ${event.shortDescription} ${event.venue} ${event.category}`
        .toLowerCase()
        .includes(normalizedQuery);
    return matchesCategory && matchesVenue && matchesDate && matchesQuery;
  });

  return (
    <>
      <div className="events-toolbar" aria-label="Filter and display events">
        <label className="events-search">
          <Search size={17} aria-hidden="true" />
          <span className="visually-hidden">Search events</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search events"
          />
        </label>
        <label className="events-select">
          <span className="visually-hidden">Category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as CategoryFilter)}
          >
            <option value="ALL">All categories</option>
            <option value="CES">CES events</option>
            <option value="CSM">CSM events</option>
          </select>
        </label>
        <label className="events-select">
          <span className="visually-hidden">Venue</span>
          <select value={venue} onChange={(event) => setVenue(event.target.value)}>
            <option value="ALL">All venues</option>
            {venues.map((item) => (
              <option value={item} key={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="events-date-filter">
          <span className="visually-hidden">Date</span>
          <CalendarDays size={16} aria-hidden="true" />
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <div className="events-view-toggle" role="group" aria-label="Event display">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            className={view === "grid" ? "active" : ""}
            onClick={() => setView("grid")}
          >
            <Grid2X2 size={17} />
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
          >
            <List size={18} />
          </button>
        </div>
      </div>
      <p className="events-result-count" aria-live="polite">
        Showing {visibleEvents.length} of {events.length} events
      </p>
      {visibleEvents.length ? (
        <div className={`event-grid${view === "list" ? " event-list-view" : ""}`}>
          {visibleEvents.map((event) => (
            <article
              className={`event-card event-card-${event.category.toLowerCase()}`}
              key={event.id}
            >
              <Link
                className="event-card-link"
                href={`/events/${event.slug}`}
                aria-label={`Full details for ${event.title}`}
              >
                <div className="event-card-image">
                  <Image
                    src={event.coverImageUrl}
                    alt=""
                    fill
                    unoptimized
                    sizes="(max-width: 650px) 100vw, (max-width: 900px) 50vw, 33vw"
                  />
                  <span className="event-badge">{event.comingSoon ? "COMING SOON" : `${event.category} EVENT`}</span>
                </div>
                <div className="event-card-content">
                  <h3>{event.title}</h3>
                  <div className="event-card-meta">
                    <span>
                      <CalendarDays size={15} aria-hidden="true" />
                      {formatDate(event.date)}
                    </span>
                    <span>
                      <Clock3 size={15} aria-hidden="true" />
                      {event.time}
                    </span>
                    <span>
                      <MapPin size={15} aria-hidden="true" />
                      {event.venue || "Venue to be announced"}
                    </span>
                  </div>
                  <p>{event.shortDescription}</p>
                  <span className="text-link">
                    Full details <span aria-hidden="true">→</span>
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="events-empty">
          No events match these filters. Try changing your search or filters.
        </div>
      )}
    </>
  );
}
