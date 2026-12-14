"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearAttendance, deleteMeeting, deleteMeetingFile, saveAttendance, saveMeeting } from "@/app/admin/records-actions";
import { stageLargeFile } from "@/lib/upload-client";
import type { AttendanceEvent, AttendanceRecord, AttendanceStatus, MeetingRecord, MemberOption } from "@/lib/records";

function memberDetail(member: MemberOption) { return [member.designation, member.department].filter(Boolean).join(" · ") || "Society member"; }

export function MeetingsEditor({ meetings, members, canWrite, canDelete }: { meetings: MeetingRecord[]; members: MemberOption[]; canWrite: boolean; canDelete: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<MeetingRecord | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, start] = useTransition();
  const [formVersion, setFormVersion] = useState(0);
  const roster = new Map(members.map((member) => [member.id, member]));
  const visible = members.filter((member) => `${member.name} ${member.designation} ${member.department}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  function reset() { setEditing(null); setSelected([]); setSearch(""); setFormVersion((value) => value + 1); }
  function edit(meeting: MeetingRecord) { setEditing(meeting); setSelected(meeting.memberIds); setSearch(""); setFormVersion((value) => value + 1); document.getElementById("meeting-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  function submit(form: FormData) {
    const files = form.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
    if (files.some((file) => file.size > 5 * 1024 * 1024)) { setNotice("Each reference file must be 5 MB or smaller."); return; }
    start(async () => {
      try {
        form.delete("files"); form.delete("members");
        selected.forEach((id) => form.append("members", id));
        for (const file of files) form.append("files", await stageLargeFile(file));
        await saveMeeting(form); reset(); setNotice("Meeting saved."); router.refresh();
      } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save the meeting."); }
    });
  }
  function remove(meeting: MeetingRecord) {
    if (!window.confirm(`Delete “${meeting.title}” and its reference files?`)) return;
    start(async () => { try { await deleteMeeting(meeting.id, meeting.revision); if (editing?.id === meeting.id) reset(); setNotice("Meeting deleted."); router.refresh(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not delete the meeting."); } });
  }
  function removeFile(meeting: MeetingRecord, fileId: string, name: string) {
    if (!window.confirm(`Delete reference file “${name}”?`)) return;
    start(async () => { try { await deleteMeetingFile(meeting.id, fileId, meeting.revision); if (editing?.id === meeting.id) reset(); setNotice("Reference file deleted."); router.refresh(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not delete the file."); } });
  }
  return <section className="admin-panel records-workspace"><div className="admin-section-heading"><div><span className="eyebrow">Private society records</span><h2>Meetings</h2><p>Keep meeting notes, attendees and reference materials together.</p></div><span className="cms-count">{meetings.length} meetings</span></div>
    {notice && <p className="records-notice" role="status">{notice}</p>}
    {canWrite && <form key={formVersion} id="meeting-editor" className="records-form" action={submit}>
      <div className="records-form-heading"><div><h3>{editing ? "Edit meeting" : "Add a meeting"}</h3><p>Choose attendees from the current team roster.</p></div>{editing && <button type="button" className="button button-outline-dark" onClick={reset}>Cancel edit</button>}</div>
      <input type="hidden" name="id" value={editing?.id ?? ""} /><input type="hidden" name="revision" value={editing?.revision ?? ""} />
      <div className="records-fields"><label className="field"><span>Meeting name</span><input name="title" defaultValue={editing?.title} maxLength={150} required /></label><label className="field"><span>Date</span><input name="date" type="date" defaultValue={editing?.date} required /></label></div>
      <details className="records-picker"><summary>Attending members <span>{selected.length} selected</span></summary><div className="records-picker-body"><label className="field"><span>Search by name, designation or department</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search members" /></label><div className="records-picker-actions"><button type="button" onClick={() => setSelected((current) => Array.from(new Set([...current, ...visible.map((member) => member.id)])))}>Select shown</button><button type="button" onClick={() => setSelected([])}>Clear selection</button></div><div className="records-member-options">{visible.map((member) => <label className="records-member-option" key={member.id}><input type="checkbox" checked={selected.includes(member.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, member.id] : current.filter((id) => id !== member.id))} /><span><strong>{member.name}</strong><small>{memberDetail(member)}</small></span></label>)}{!visible.length && <p>No matching members.</p>}{selected.filter((id) => !roster.has(id)).map((id) => <label className="records-member-option" key={id}><input type="checkbox" checked onChange={() => setSelected((current) => current.filter((item) => item !== id))} /><span><strong>Former member</strong><small>Removed from the current roster</small></span></label>)}</div></div></details>
      <label className="field"><span>Meeting notes</span><textarea name="notes" rows={5} maxLength={20000} defaultValue={editing?.notes} placeholder="Discussion points, decisions and next steps" /></label>
      <label className="field"><span>Reference materials</span><input name="files" type="file" multiple /><small>Up to 10 files per meeting; 5 MB maximum per file. New files are added to existing materials.</small></label>
      <button className="button button-primary" disabled={pending} type="submit">{pending ? "Saving…" : editing ? "Save changes" : "Save meeting"}</button>
    </form>}
    <div className="records-list-heading"><h3>Meeting records</h3><p>Attendee details reflect the latest roster.</p></div><div className="records-list">{meetings.map((meeting) => <article className="records-card" key={meeting.id}><div className="records-card-head"><div><span className="records-date">{meeting.date}</span><h4>{meeting.title}</h4><p>{meeting.memberIds.length} attendees · {meeting.files.length} reference files</p></div><div className="records-card-actions">{canWrite && <button type="button" disabled={pending} onClick={() => edit(meeting)}>Edit</button>}{canDelete && <button type="button" disabled={pending} onClick={() => remove(meeting)}>Delete</button>}</div></div><details><summary>View meeting details</summary><div className="records-card-body"><h5>Attendees</h5><ul>{meeting.memberIds.map((id) => { const member = roster.get(id); return <li key={id}><strong>{member?.name ?? "Former member"}</strong>{member && <span>{memberDetail(member)}</span>}</li>; })}{!meeting.memberIds.length && <li>No attendees selected.</li>}</ul><h5>Notes</h5><p className="records-notes">{meeting.notes || "No notes added."}</p><h5>Reference materials</h5>{meeting.files.length ? <ul>{meeting.files.map((file) => <li key={file.id}><a href={`/api/admin/meeting-file/${file.id}`}>{file.name}</a>{canDelete && <button type="button" className="records-remove-file" disabled={pending} onClick={() => removeFile(meeting, file.id, file.name)}>Remove</button>}</li>)}</ul> : <p>No reference materials.</p>}</div></details></article>)}{!meetings.length && <p className="records-empty">No meetings yet.</p>}</div>
  </section>;
}

export function AttendanceEditor({ events, records, members, canWrite, canDelete }: { events: AttendanceEvent[]; records: AttendanceRecord[]; members: MemberOption[]; canWrite: boolean; canDelete: boolean }) {
  const router = useRouter();
  const [eventRef, setEventRef] = useState("");
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [revision, setRevision] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, start] = useTransition();
  const currentEvent = events.find((event) => event.ref === eventRef);
  const visible = members.filter((member) => `${member.name} ${member.designation} ${member.department}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  function choose(ref: string) { const record = records.find((item) => item.eventRef === ref); const ids = new Set(members.map((member) => member.id)); setEventRef(ref); setStatuses(Object.fromEntries(Object.entries(record?.statuses ?? {}).filter(([id]) => ids.has(id)))); setRevision(record?.revision ?? null); setNotice(""); }
  function save() { start(async () => { try { await saveAttendance(eventRef, statuses, revision); setNotice("Attendance saved. Reload the event before making more changes."); setEventRef(""); setRevision(null); router.refresh(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save attendance."); } }); }
  function clear() { if (!window.confirm("Delete all saved attendance for this event?")) return; start(async () => { try { await clearAttendance(eventRef, revision); setEventRef(""); setStatuses({}); setRevision(null); setNotice("Attendance deleted."); router.refresh(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not delete attendance."); } }); }
  const counts = { present: Object.values(statuses).filter((status) => status === "present").length, absent: Object.values(statuses).filter((status) => status === "absent").length, excused: Object.values(statuses).filter((status) => status === "excused").length };
  return <section className="admin-panel records-workspace"><div className="admin-section-heading"><div><span className="eyebrow">Private event records</span><h2>Quick Attendance</h2><p>Choose any public or internal event, past or upcoming, and record each member’s attendance.</p></div></div>
    {notice && <p className="records-notice" role="status">{notice}</p>}
    <div className="records-form"><label className="field"><span>Choose an event</span><select value={eventRef} onChange={(event) => choose(event.target.value)}><option value="">Select an event</option>{events.map((event) => <option key={event.ref} value={event.ref}>{event.title} — {event.date} — {event.source}</option>)}</select></label>{!events.length && <p>No events are available yet.</p>}</div>
    {currentEvent && <><div className="records-summary"><div><span>Event</span><strong>{currentEvent.title}</strong><small>{currentEvent.date} · {currentEvent.source}</small></div><div><span>Present</span><strong>{counts.present}</strong></div><div><span>Absent</span><strong>{counts.absent}</strong></div><div><span>Excused</span><strong>{counts.excused}</strong></div></div><div className="records-toolbar"><label className="field"><span>Find a member</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, designation or department" /></label>{canWrite && <button type="button" className="button button-outline-dark" onClick={() => setStatuses((current) => ({ ...current, ...Object.fromEntries(visible.map((member) => [member.id, "present" as const])) }))}>Mark shown present</button>}</div><div className="records-attendance-list">{visible.map((member) => <div className="records-attendance-row" key={member.id}><div><strong>{member.name}</strong><small>{memberDetail(member)}</small></div><label><span className="sr-only">Attendance for {member.name}</span><select disabled={!canWrite || pending} value={statuses[member.id] ?? ""} onChange={(event) => { const value = event.target.value as AttendanceStatus | ""; setStatuses((current) => { const next = { ...current }; if (value) next[member.id] = value; else delete next[member.id]; return next; }); }}><option value="">Not marked</option><option value="present">Present</option><option value="absent">Absent</option><option value="excused">Excused</option></select></label></div>)}{!visible.length && <p className="records-empty">No matching members.</p>}</div><div className="records-footer">{canWrite && <button className="button button-primary" type="button" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save attendance"}</button>}{canDelete && revision && <button className="button button-outline-dark" type="button" disabled={pending} onClick={clear}>Delete attendance</button>}</div></>}
  </section>;
}
