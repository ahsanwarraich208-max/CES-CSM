"use client";

import Image from "next/image";
import { useMemo, useState, useTransition, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import type { SocietyEvent } from "@/lib/data";
import { saveEventsSpreadsheet, saveTimetable } from "@/app/admin/actions";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const timeSlots = ["8:00 – 9:30", "9:30 – 11:00", "11:00 – 12:30", "12:30 – 2:00", "2:15 – 3:45", "3:45 – 5:15"];

type TimetableCell = { timeSlot: string; day: string; heads: string[]; execs: string[] };
type EditableEvent = Pick<SocietyEvent,
  "id" | "title" | "date" | "venue" | "time" | "category" | "participantCount" |
  "totalBudget" | "totalExpenses" | "shortDescription" | "fullDescription" | "speakers" | "comingSoon"
>;

function names(value: string) {
  const parsed = value.split(/[\r\n,;]+/).map((name) => name.trim()).filter(Boolean);
  return parsed.length ? parsed : ["None"];
}

export function TimetableEditor({ slots, members, editable = true }: { slots: TimetableCell[]; members: string[]; editable?: boolean }) {
  const [rows, setRows] = useState(slots);
  const [filter, setFilter] = useState("");
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");
  const cells = useMemo(() => new Map(rows.map((slot) => [`${slot.timeSlot}|${slot.day}`, slot])), [rows]);

  function updateCell(timeSlot: string, day: string, role: "heads" | "execs", value: string) {
    setRows((current) => current.map((slot) =>
      slot.timeSlot === timeSlot && slot.day === day ? { ...slot, [role]: names(value) } : slot,
    ));
  }

  function save() {
    setFeedback("");
    const formData = new FormData();
    formData.set("slots", JSON.stringify(rows));
    startTransition(async () => {
      try {
        await saveTimetable(formData);
        setFeedback("Timetable saved. Public pages will use the latest data.");
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : "The timetable could not be saved.");
      }
    });
  }

  function exportWorkbook() {
    const sheetRows = timeSlots.map((timeSlot) => {
      const row: Record<string, string> = { "Time Slot": timeSlot };
      for (const day of days) {
        const slot = cells.get(`${timeSlot}|${day}`);
        row[day] = `Heads: ${(slot?.heads ?? ["None"]).join("; ")}\nExecs: ${(slot?.execs ?? ["None"]).join("; ")}`;
      }
      return row;
    });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sheetRows), "Timetable");
    XLSX.writeFile(workbook, "CES_Timetable.xlsx");
    setFeedback("Timetable exported to Excel.");
  }

  return <section className="cms-editor-section">
    <div className="cms-editor-toolbar">
      <label className="field"><span>Highlight member</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">All members</option>{members.map((member) => <option key={member} value={member}>{member}</option>)}</select></label>
      <div className="cms-editor-actions"><button className="button button-outline-dark" type="button" onClick={exportWorkbook}>Export to Excel</button>{editable && <button className="button button-primary" type="button" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save changes"}</button>}</div>
    </div>
    {feedback && <p className="cms-feedback" role="status">{feedback}</p>}
    <div className="admin-timetable cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable timetable"><table className="admin-table timetable-edit-table"><thead><tr><th>Time slot</th>{days.map((day) => <th key={day}>{day}</th>)}</tr></thead><tbody>
      {timeSlots.map((timeSlot) => <tr key={timeSlot}><th scope="row">{timeSlot}</th>{days.map((day) => {
        const slot = cells.get(`${timeSlot}|${day}`) ?? { timeSlot, day, heads: ["None"], execs: ["None"] };
        const active = !filter || slot.heads.includes(filter) || slot.execs.includes(filter);
        return <td className={filter ? (active ? "timetable-highlight" : "timetable-dimmed") : ""} key={day}>
          <label className="timetable-edit-role"><span className="timetable-role-label timetable-head-label">Heads</span><textarea aria-label={`Heads for ${timeSlot}, ${day}`} value={slot.heads.join(", ")} readOnly={!editable} onChange={(event) => updateCell(timeSlot, day, "heads", event.target.value)} /></label>
          <label className="timetable-edit-role"><span className="timetable-role-label timetable-exec-label">Execs</span><textarea aria-label={`Execs for ${timeSlot}, ${day}`} value={slot.execs.join(", ")} readOnly={!editable} onChange={(event) => updateCell(timeSlot, day, "execs", event.target.value)} /></label>
        </td>;
      })}</tr>)}
    </tbody></table></div>
    <p className="form-note">The provided timetable contains six time slots and six days. Separate multiple names with commas or semicolons; use “None” for an empty assignment.</p>
  </section>;
}

const columns: Array<{ key: keyof EditableEvent; label: string; kind?: "number" | "date" | "category" | "checkbox" | "textarea" }> = [
  { key: "title", label: "Event name" },
  { key: "date", label: "Date", kind: "date" },
  { key: "venue", label: "Venue" },
  { key: "time", label: "Time" },
  { key: "category", label: "Category", kind: "category" },
  { key: "participantCount", label: "Participants", kind: "number" },
  { key: "totalBudget", label: "Budget", kind: "number" },
  { key: "totalExpenses", label: "Expenses", kind: "number" },
  { key: "shortDescription", label: "Short description", kind: "textarea" },
  { key: "fullDescription", label: "Description", kind: "textarea" },
  { key: "speakers", label: "Speakers" },
  { key: "comingSoon", label: "Coming soon", kind: "checkbox" },
];

function eventValue(event: EditableEvent, key: keyof EditableEvent) {
  const value = event[key];
  if (key === "speakers") return (value as string[]).join(", ");
  if (key === "totalBudget" || key === "totalExpenses") return value ?? "";
  if (key === "comingSoon") return value;
  return value;
}

function excelDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
  }
  const text = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parsed = new Date(text);
  return text && !Number.isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : "";
}

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z]/g, "");
}

function importedValue(row: Record<string, unknown>, ...names: string[]) {
  const aliases = new Set(names.map(normalizeHeader));
  const entry = Object.entries(row).find(([key]) => aliases.has(normalizeHeader(key)));
  return entry?.[1] ?? "";
}

export function EventsSpreadsheetEditor({ events, editable = true }: { events: SocietyEvent[]; editable?: boolean }) {
  const [rows, setRows] = useState<EditableEvent[]>(events.map(({ id, title, date, venue, time, category, participantCount, totalBudget, totalExpenses, shortDescription, fullDescription, speakers, comingSoon }) => ({
    id, title, date, venue, time, category, participantCount, totalBudget, totalExpenses, shortDescription, fullDescription, speakers, comingSoon,
  })));
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");

  function update(index: number, key: keyof EditableEvent, value: string | number | boolean | null) {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? {
      ...row,
      [key]: key === "speakers" ? String(value).split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean) : value,
    } : row));
  }

  async function importWorkbook(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback("");
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("The workbook has no worksheet.");
      const imported = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
      if (!imported.length || imported.length > 500) throw new Error("The sheet must contain between 1 and 500 event rows.");
      const parsed = imported.map((row) => {
        const title = String(importedValue(row, "Event Name", "Title")).trim();
        const date = excelDate(importedValue(row, "Date", "Event Date"));
        const categoryText = String(importedValue(row, "Category", "Event Stream")).toUpperCase();
        const existing = rows.find((item) => item.title.toLowerCase() === title.toLowerCase());
        return {
          id: String(importedValue(row, "ID", "Object ID")).trim() || existing?.id || "",
          title,
          date,
          venue: String(importedValue(row, "Venue", "Place")).trim(),
          time: String(importedValue(row, "Time")).trim(),
          category: categoryText.includes("CSM") ? "CSM" as const : "CES" as const,
          participantCount: Number(importedValue(row, "Participant Count", "Participants")) || 0,
          totalBudget: Number(importedValue(row, "Budget", "Total Budget")) || null,
          totalExpenses: Number(importedValue(row, "Expenses", "Total Expenses")) || null,
          shortDescription: String(importedValue(row, "Short Description")).trim(),
          fullDescription: String(importedValue(row, "Full Description", "Description")).trim(),
          speakers: String(importedValue(row, "Speakers", "Guests")).split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean),
          comingSoon: ["true", "yes", "1"].includes(String(importedValue(row, "Coming Soon")).toLowerCase()),
        };
      });
      if (parsed.some((row) => !row.title || !row.date)) throw new Error("Every imported row needs an event name and valid date.");
      setRows(parsed);
      setFeedback(`${parsed.length} event rows loaded. Review them and choose Save changes to write to MongoDB.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "The workbook could not be read.");
    } finally {
      event.target.value = "";
    }
  }

  function exportWorkbook() {
    const workbookRows = rows.map((row) => ({
      ID: row.id,
      "Event Name": row.title,
      Date: row.date,
      Venue: row.venue,
      Time: row.time,
      Category: row.category,
      "Participant Count": row.participantCount,
      Budget: row.totalBudget ?? "",
      Expenses: row.totalExpenses ?? "",
      "Short Description": row.shortDescription,
      "Full Description": row.fullDescription,
      Speakers: row.speakers.join(", "),
      "Coming Soon": row.comingSoon ? "Yes" : "No",
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(workbookRows), "Events");
    XLSX.writeFile(workbook, "CES_CSM_Events.xlsx");
    setFeedback("Events exported to Excel.");
  }

  function save() {
    setFeedback("");
    const formData = new FormData();
    formData.set("rows", JSON.stringify(rows));
    startTransition(async () => {
      try {
        await saveEventsSpreadsheet(formData);
        setFeedback("Event rows saved to MongoDB.");
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : "Events could not be saved.");
      }
    });
  }

  return <section className="cms-editor-section">
    <div className="cms-editor-toolbar">
      {editable && <label className="button button-outline-dark cms-upload-button">Upload Excel<input type="file" accept=".xlsx,.xls" onChange={importWorkbook} /></label>}
      <div className="cms-editor-actions"><button className="button button-outline-dark" type="button" onClick={exportWorkbook}>Export to Excel</button>{editable && <button className="button button-primary" type="button" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save changes"}</button>}</div>
    </div>
    {feedback && <p className="cms-feedback" role="status">{feedback}</p>}
    <div className="admin-table-wrap cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table"><table className="admin-table spreadsheet-table"><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>
      {rows.map((row, index) => <tr key={row.id || `${row.title}-${index}`}>{columns.map((column) => <td key={column.key}>
        {column.kind === "category" ? <select aria-label={`${column.label} for ${row.title}`} value={String(eventValue(row, column.key))} disabled={!editable} onChange={(event) => update(index, column.key, event.target.value)}><option value="CES">CES</option><option value="CSM">CSM</option></select>
          : column.kind === "checkbox" ? <input aria-label={`${column.label} for ${row.title}`} type="checkbox" checked={Boolean(eventValue(row, column.key))} disabled={!editable} onChange={(event) => update(index, column.key, event.target.checked)} />
            : column.kind === "textarea" ? <textarea aria-label={`${column.label} for ${row.title}`} value={String(eventValue(row, column.key) ?? "")} readOnly={!editable} onChange={(event) => update(index, column.key, event.target.value)} />
              : <input aria-label={`${column.label} for ${row.title}`} type={column.kind ?? "text"} min={column.kind === "number" ? "0" : undefined} value={String(eventValue(row, column.key) ?? "")} readOnly={!editable} onChange={(event) => update(index, column.key, column.kind === "number" ? (event.target.value === "" ? null : Number(event.target.value)) : event.target.value)} />}
      </td>)}</tr>)}
    </tbody></table></div>
    {!rows.length && <p className="form-note">There are no events yet. Add one from the event manager or upload an Excel file.</p>}
  </section>;
}

export function MemberPortrait({ src, name }: { src: string; name: string }) {
  return <Image src={src} alt={`Profile photo for ${name}`} width={64} height={64} unoptimized className="admin-avatar" />;
}
