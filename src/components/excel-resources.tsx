"use client";

import { useState } from "react";
import { ArrowDownToLine, CalendarDays, CheckCircle2, FileSpreadsheet, Handshake, ListChecks, Search, Wallet } from "lucide-react";

type EventOption = { ref: string; title: string; date: string; category: string };
type ExportKind = "responsibilities" | "finance" | "sponsors";
const options: Record<ExportKind, { title: string; description: string; icon: typeof Wallet }> = {
  responsibilities: { title: "Responsibilities", description: "Assignments and duties for selected events.", icon: ListChecks },
  finance: { title: "Finance", description: "Expense sheets, budgets and receipt names.", icon: Wallet },
  sponsors: { title: "Sponsorships", description: "Contributions and sponsor commitments.", icon: Handshake },
};

function EventExport({ kind, events }: { kind: ExportKind; events: EventOption[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const { title, description, icon: Icon } = options[kind];
  const filtered = events.filter((event) => `${event.title} ${event.category} ${event.date}`.toLowerCase().includes(query.toLowerCase().trim()));
  function toggle(ref: string) {
    setSelected((current) => current.includes(ref) ? current.filter((item) => item !== ref) : current.length < 100 ? [...current, ref] : current);
    setError("");
  }
  return <form className="excel-resource-card excel-event-card" action="/api/admin/export" method="get" onSubmit={(event) => { if (!selected.length) { event.preventDefault(); setError("Choose at least one event to export."); } }}>
    <input type="hidden" name="kind" value={kind} />
    <div className="excel-card-heading"><span className="excel-card-icon"><Icon size={21} /></span><div><h3>{title}</h3><p>{description}</p></div></div>
    <div className="excel-select-heading"><strong>Select events</strong><span>{selected.length} selected</span></div>
    <label className="excel-event-search"><Search size={16} aria-hidden="true" /><span className="sr-only">Search {title} events</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events" /></label>
    <div className="excel-select-actions"><button type="button" onClick={() => { setSelected((current) => Array.from(new Set([...current, ...filtered.map((event) => event.ref.toLowerCase())])).slice(0,100)); setError(""); }}>Select visible</button><button type="button" onClick={() => setSelected([])}>Clear selection</button></div>
    <div className="excel-event-list" role="group" aria-label={`${title} events`}>
      {filtered.map((event) => { const ref = event.ref.toLowerCase(); return <label className="excel-event-option" key={ref}><input type="checkbox" name="event" value={ref} checked={selected.includes(ref)} onChange={() => toggle(ref)} /><span><strong>{event.title}</strong><small>{event.category} · {event.date}</small></span></label>; })}
      {!filtered.length && <p className="excel-empty">{events.length ? "No events match your search." : "No events are available yet."}</p>}
    </div>
    {/* Keep filtered-out selections in the submitted form. */}
    {selected.filter((ref) => !filtered.some((event) => event.ref.toLowerCase() === ref)).map((ref) => <input key={ref} type="hidden" name="event" value={ref} />)}
    <p className="excel-card-note">Choose up to 100 events. Each event gets its own worksheet.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-outline-dark excel-download" type="submit" disabled={!events.length}><ArrowDownToLine size={17} /> Export selected</button>
  </form>;
}

export function ExcelResources({ events, canCalendar, kinds }: { events: EventOption[]; canCalendar: boolean; kinds: ExportKind[] }) {
  return <section className="excel-resources">
    <div className="excel-resources-hero"><div><span className="excel-kicker"><FileSpreadsheet size={16} /> EXPORT CENTRE</span><h2>Your records, ready to share.</h2><p>Download the complete event calendar, or choose the events you need for each report.</p></div><div className="excel-hero-note"><CheckCircle2 size={19} /><span>Exports use saved data<br /><strong>Excel workbook · .xlsx</strong></span></div></div>
    {canCalendar && <div className="excel-calendar-card"><span className="excel-card-icon"><CalendarDays size={23} /></span><div><span className="excel-overline">COMPLETE EXPORT</span><h3>Event Calendar</h3><p>Download every saved internal event and calendar column in one workbook.</p></div><a className="button button-primary" href="/api/admin/export?kind=calendar"><ArrowDownToLine size={17} /> Export full calendar</a></div>}
    {kinds.length > 0 && <><div className="excel-section-heading"><div><span className="excel-overline">CUSTOM EXPORTS</span><h3>Choose your events</h3><p>Select one or more events for each report.</p></div></div><div className="excel-resource-grid">{kinds.map((kind) => <EventExport key={kind} kind={kind} events={events} />)}</div></>}
    <p className="excel-attachments-note">Attachment names are included where available. Download the actual files separately from their event records.</p>
    <div className="excel-templates"><div><span className="excel-overline">START FROM SCRATCH</span><h3>Excel templates</h3><p>Download a blank workbook to prepare your records.</p></div><div><a href="/templates/CES_CSM_Event_Details_2026-27.xlsx" download><FileSpreadsheet size={18} /><span>Event details template</span><ArrowDownToLine size={17} /></a><a href="/templates/Event_Record_Template_2026(1) (1).xlsx" download><FileSpreadsheet size={18} /><span>Event record template</span><ArrowDownToLine size={17} /></a></div></div>
  </section>;
}
