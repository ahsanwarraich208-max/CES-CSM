"use client";

import { useRef, useState, useTransition } from "react";
import { uploadCalendarReference } from "@/app/admin/calendar-reference-actions";
import { useRouter } from "next/navigation";
import { stageLargeFile } from "@/lib/upload-client";
import * as XLSX from "xlsx";
import { deleteCalendarSelection, setCalendarExecuted } from "@/app/admin/calendar-bulk-actions";
import {
  addCalendarColumn,
  deleteCalendarColumn,
  deleteInternalEvent,
  saveInternalEvent,
} from "@/app/admin/actions";

export type CalendarEventRow = {
  id: string | null;
  title: string;
  date: string;
  venue: string;
  time: string;
  category: string;
  participantCount: number;
  maleParticipants: string[];
  femaleParticipants: string[];
  budget: number | null;
  expenses: number | null;
  budgetFileName: string | null;
  expensesFileName: string | null;
  referenceFileName: string | null;
  shortDescription: string;
  detailedDescription: string;
  guests: string[];
  customValues: string[];
  comingSoon: boolean;
  executed: boolean;
};

type CalendarColumn = { id: string; title: string; order: number };
type DraftEvent = Omit<CalendarEventRow, "maleParticipants" | "femaleParticipants" | "guests" | "budget" | "expenses"> & {
  clientKey: string;
  maleParticipants: string;
  femaleParticipants: string;
  guests: string;
  budget: string;
  expenses: string;
};

const tableClass = "admin-table event-calendar-table w-full border border-gray-300";
const cellClass = "border border-gray-300 p-3 align-top";

function displayDate(value: string) {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB");
}

function fileLink(id: string | null, kind: "budget" | "expenses", name: string | null) {
  if (!id || !name) return null;
  return <a className="event-calendar-file-link" href={`/api/admin/files/${id}?type=${kind}`} target="_blank" rel="noreferrer">{name}</a>;
}

export function AdminEventCalendar({
  events,
  columns,
  canEdit,
  canDelete,
}: {
  events: CalendarEventRow[];
  columns: CalendarColumn[];
  canEdit: boolean;
  canDelete: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<DraftEvent[]>(() => events.map((event, index) => ({
    ...event,
    clientKey: event.id ?? `event-${index}`,
    maleParticipants: event.maleParticipants.join(", "),
    femaleParticipants: event.femaleParticipants.join(", "),
    guests: event.guests.join(", "),
    budget: event.budget === null ? "" : String(event.budget),
    expenses: event.expenses === null ? "" : String(event.expenses),
  })));
  const nextRow = useRef(0);
  const router = useRouter();
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [pending, startTransition] = useTransition();
  const toggle = (items: string[], id: string) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id];

  function exportExcel() {
    const reserved = new Set(["eventname", "eventtitle", "title", "event", "date", "eventdate", "venue", "location", "time", "eventtime", "category", "eventcategory", "type", "participantscount", "participantcount", "totalparticipants", "maleparticipantsnames", "maleparticipants", "femaleparticipantsnames", "femaleparticipants", "budget", "totalbudget", "expenses", "totalexpenses", "shortdescription", "detaileddescription", "fulldescription", "description", "guests", "speakers", "comingsoon", "executed", "eventexecuted", "completed"]);
    const customHeaders = columns.map((column) => { let name = column.title; let key = name.toLowerCase().replace(/[^a-z0-9]/g, ""); while (reserved.has(key)) { name = `Custom ${name}`; key = name.toLowerCase().replace(/[^a-z0-9]/g, ""); } reserved.add(key); return name; });
    const data = events.map((event) => { const record: Record<string, string | number> = { "Event Name": event.title, "Event Date": event.date, "Venue": event.venue, "Time": event.time, "Category": event.category, "Participant Count": event.participantCount, "Male Participants": event.maleParticipants.join("; "), "Female Participants": event.femaleParticipants.join("; "), "Budget": event.budget ?? "", "Expenses": event.expenses ?? "", "Short Description": event.shortDescription, "Detailed Description": event.detailedDescription, "Guests": event.guests.join("; "), "Executed": event.executed ? "Yes" : "No", "Coming Soon": event.comingSoon ? "Yes" : "No" }; columns.forEach((column, index) => { record[customHeaders[index]] = event.customValues[index] ?? ""; }); return record; });
    const workbook = XLSX.utils.book_new();
    const headers = ["Event Name", "Event Date", "Venue", "Time", "Category", "Participant Count", "Male Participants", "Female Participants", "Budget", "Expenses", "Short Description", "Detailed Description", "Guests", "Executed", "Coming Soon", ...customHeaders];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data, { header: headers }), "Event Calendar");
    const attachments = events.filter((event) => event.budgetFileName || event.expensesFileName || event.referenceFileName).map((event) => ({ "Event Name": event.title, "Event Date": event.date, "Budget attachment": event.budgetFileName ?? "", "Expenses attachment": event.expensesFileName ?? "", "Reference material": event.referenceFileName ?? "" }));
    if (attachments.length) XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(attachments), "Attachment names");
    XLSX.writeFile(workbook, "CES_Internal_Event_Calendar.xlsx");
    setFeedback("Exported saved calendar data. Attachments are not included in the workbook.");
  }

  function uploadReference(id: string, file: File | undefined) {
    if (!file) return;
    startTransition(async () => { try { const data = new FormData(); data.set("id", id); data.set("file", await stageLargeFile(file)); const result = await uploadCalendarReference(data); setRows((current) => current.map((row) => row.id === id ? { ...row, referenceFileName: file.name } : row)); setFeedback(result.message); } catch (error) { setFeedback(error instanceof Error ? error.message : "Upload failed."); } });
  }

  function updateExecuted(row: DraftEvent, checked: boolean) {
    if (!row.id) return;
    startTransition(async () => { try { await setCalendarExecuted(row.id!, checked); changeRow(row.clientKey, "executed", checked); setFeedback("Execution status saved."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not save execution status."); } });
  }

  function deleteSelected() {
    if (!selectedRows.length && !selectedColumns.length) return;
    const warning = `Delete ${selectedRows.length} selected event(s) and ${selectedColumns.length} custom column(s)? Event attachments and linked internal responsibilities will also be deleted; selected column values will be removed from every remaining event. This cannot be undone.`;
    if (!window.confirm(warning)) return;
    startTransition(async () => { try { const result = await deleteCalendarSelection(selectedRows, selectedColumns, columns.map((column) => column.id)); setSelectedRows([]); setSelectedColumns([]); setFeedback(result.message); router.refresh(); } catch (error) { setFeedback(error instanceof Error ? error.message : "Deletion failed."); } });
  }

  function changeRow(clientKey: string, key: keyof DraftEvent, value: string | number | boolean) {
    setRows((current) => current.map((row) => row.clientKey === clientKey ? { ...row, [key]: value } : row));
  }

  function addRow() {
    const clientKey = `new-event-${nextRow.current++}`;
    setRows((current) => [...current, {
      id: null,
      clientKey,
      title: "",
      date: "",
      venue: "",
      time: "",
      category: "CES",
      participantCount: 0,
      maleParticipants: "",
      femaleParticipants: "",
      budget: "",
      expenses: "",
      budgetFileName: null,
      expensesFileName: null,
      referenceFileName: null,
      shortDescription: "",
      detailedDescription: "",
      guests: "",
      customValues: columns.map(() => ""),
      comingSoon: false,
      executed: false,
    }]);
  }

  return <div className="admin-calendar-editor">
    <div className="calendar-bulk-toolbar">{canEdit && columns.length > 0 && <label><input type="checkbox" checked={columns.every((column) => selectedColumns.includes(column.id))} onChange={(event) => setSelectedColumns(event.target.checked ? columns.map((column) => column.id) : [])} /> Select all custom columns</label>}<button className="button button-outline-dark" type="button" onClick={exportExcel}>Export saved data to Excel</button>{(canDelete || canEdit) && <button className="button button-outline-dark" type="button" disabled={pending || (!selectedRows.length && !selectedColumns.length)} onClick={deleteSelected}>{pending ? "Deleting..." : `Delete selected (${selectedRows.length} events, ${selectedColumns.length} columns)`}</button>}</div><p className="form-note">Select rows or custom columns to delete. Export includes saved data and attachment names; download attachments separately.</p>{feedback && <p className="cms-feedback" role="status">{feedback}</p>}
    <div className="admin-table-wrap cms-table-scroll event-calendar-scroll" tabIndex={0} role="region" aria-label="Scrollable event calendar">
      <table className={tableClass}>
        <thead className="bg-blue-50 text-left">
          <tr>
            {canDelete && <th className={cellClass} scope="col"><label><input type="checkbox" aria-label="Select all saved events" checked={rows.some((row) => row.id) && rows.filter((row) => row.id).every((row) => selectedRows.includes(row.id!))} onChange={(event) => setSelectedRows(event.target.checked ? rows.flatMap((row) => row.id ? [row.id] : []) : [])} /> Select all events</label></th>}
            <th className={cellClass} scope="col">Event Name</th>
            <th className={cellClass} scope="col">Date</th>
            <th className={cellClass} scope="col">Venue</th>
            <th className={cellClass} scope="col">Time</th>
            <th className={cellClass} scope="col">Category</th>
            <th className={cellClass} scope="col">Participants COUNT</th>
            <th className={cellClass} scope="col">Male Participants (Names)</th>
            <th className={cellClass} scope="col">Female Participants (Names)</th>
            <th className={cellClass} scope="col">Budget</th>
            <th className={cellClass} scope="col">Expenses</th>
            <th className={cellClass} scope="col">Short Description</th>
            <th className={cellClass} scope="col">Detailed Description</th>
            <th className={cellClass} scope="col">Guests</th>
            <th className={cellClass} scope="col">Reference material</th>
            <th className={cellClass} scope="col">Executed</th>
            {columns.map((column) => <th className={cellClass} scope="col" key={column.id}>
              <span>{column.title}</span>
              {canEdit && <label className="calendar-column-select"><input type="checkbox" aria-label={`Select ${column.title} column`} checked={selectedColumns.includes(column.id)} onChange={() => setSelectedColumns((current) => toggle(current, column.id))} /> Select column</label>}
              {editing && canEdit && <form action={deleteCalendarColumn} className="event-calendar-column-delete" onSubmit={(event) => { if (!window.confirm(`Delete the ${column.title} column and its values from every event?`)) event.preventDefault(); }}>
                <input type="hidden" name="id" value={column.id} />
                <button className="admin-text-button" type="submit" aria-label={`Delete ${column.title} column`}>Delete column</button>
              </form>}
            </th>)}
            <th className={cellClass} scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const formId = `calendar-row-${row.clientKey}`;
            return <tr className="odd:bg-gray-50 border-b border-gray-200" key={row.clientKey}>
              {canDelete && <td className={cellClass}>{row.id && <input type="checkbox" aria-label={`Select ${row.title || "event"}`} checked={selectedRows.includes(row.id)} onChange={() => setSelectedRows((current) => toggle(current, row.id!))} />}</td>}
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Event name" className="event-calendar-input" name="title" form={formId} value={row.title} required onChange={(event) => changeRow(row.clientKey, "title", event.target.value)} />
                : row.title || "—"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Date" className="event-calendar-input" name="date" type="date" form={formId} value={row.date} required onChange={(event) => changeRow(row.clientKey, "date", event.target.value)} />
                : displayDate(row.date)}</td>
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Venue" className="event-calendar-input" name="venue" form={formId} value={row.venue} onChange={(event) => changeRow(row.clientKey, "venue", event.target.value)} />
                : row.venue || "—"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Time" className="event-calendar-input" name="time" form={formId} value={row.time} onChange={(event) => changeRow(row.clientKey, "time", event.target.value)} />
                : row.time || "—"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <select aria-label="Category" className="event-calendar-input" name="category" form={formId} value={row.category} onChange={(event) => changeRow(row.clientKey, "category", event.target.value)}><option value="CES">CES</option><option value="CSM">CSM</option></select>
                : row.category}</td>
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Participants count" className="event-calendar-input" name="participantCount" type="number" min="0" step="1" form={formId} value={row.participantCount} onChange={(event) => changeRow(row.clientKey, "participantCount", Number(event.target.value))} />
                : row.participantCount}</td>
              <td className={cellClass}>{editing && canEdit
                ? <textarea aria-label="Male participant names" className="event-calendar-input" name="maleParticipants" form={formId} value={row.maleParticipants} onChange={(event) => changeRow(row.clientKey, "maleParticipants", event.target.value)} />
                : row.maleParticipants || "—"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <textarea aria-label="Female participant names" className="event-calendar-input" name="femaleParticipants" form={formId} value={row.femaleParticipants} onChange={(event) => changeRow(row.clientKey, "femaleParticipants", event.target.value)} />
                : row.femaleParticipants || "—"}</td>
              <td className={cellClass}>
                {editing && canEdit && <input aria-label="Budget" className="event-calendar-input" name="budget" type="number" min="0" step="0.01" form={formId} value={row.budget} onChange={(event) => changeRow(row.clientKey, "budget", event.target.value)} />}
                {!editing && (row.budget ?? "—")}
                {fileLink(row.id, "budget", row.budgetFileName)}
                {editing && canEdit && <input aria-label="Upload budget PDF or Excel" className="event-calendar-file-input" name="budgetFile" type="file" accept=".pdf,.xls,.xlsx" form={formId} />}
              </td>
              <td className={cellClass}>
                {editing && canEdit && <input aria-label="Expenses" className="event-calendar-input" name="expenses" type="number" min="0" step="0.01" form={formId} value={row.expenses} onChange={(event) => changeRow(row.clientKey, "expenses", event.target.value)} />}
                {!editing && (row.expenses ?? "—")}
                {fileLink(row.id, "expenses", row.expensesFileName)}
                {editing && canEdit && <input aria-label="Upload expenses PDF or Excel" className="event-calendar-file-input" name="expensesFile" type="file" accept=".pdf,.xls,.xlsx" form={formId} />}
              </td>
              <td className={cellClass}>{editing && canEdit
                ? <textarea aria-label="Short description" className="event-calendar-input" name="shortDescription" form={formId} value={row.shortDescription} onChange={(event) => changeRow(row.clientKey, "shortDescription", event.target.value)} />
                : row.shortDescription || "—"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <textarea aria-label="Detailed description" className="event-calendar-input" name="detailedDescription" form={formId} value={row.detailedDescription} onChange={(event) => changeRow(row.clientKey, "detailedDescription", event.target.value)} />
                : row.detailedDescription || "—"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Guests" className="event-calendar-input" name="guests" form={formId} value={row.guests} onChange={(event) => changeRow(row.clientKey, "guests", event.target.value)} />
                : row.guests || "—"}</td>
              <td className={cellClass}>{row.id && row.referenceFileName && <a className="event-calendar-file-link" href={`/api/admin/calendar-reference/${row.id}`}>{row.referenceFileName}</a>}{editing && canEdit && row.id && <label className="event-calendar-file-input"><span>{row.referenceFileName ? "Replace reference file" : "Upload reference file"} (max 5 MB)</span><input type="file" disabled={pending} onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; uploadReference(row.id!, file); }} /></label>}{!row.id && "Save the event first"}{row.id && !row.referenceFileName && !editing && "?"}</td>
              <td className={cellClass}>{editing && canEdit
                ? <input aria-label="Event executed" type="checkbox" name="executed" form={formId} checked={row.executed} onChange={(event) => changeRow(row.clientKey, "executed", event.target.checked)} />
                : <input type="checkbox" aria-label={`Executed: ${row.title}`} checked={row.executed} disabled={!canEdit || pending || !row.id} onChange={(event) => updateExecuted(row, event.target.checked)} />}</td>
              {columns.map((column, index) => <td className={cellClass} key={column.id}>{editing && canEdit
                ? <input aria-label={column.title} className="event-calendar-input" name="customValues" form={formId} value={row.customValues[index] ?? ""} onChange={(event) => setRows((current) => current.map((item) => item.clientKey === row.clientKey ? {
                  ...item,
                  customValues: item.customValues.map((value, valueIndex) => valueIndex === index ? event.target.value : value),
                } : item))} />
                : row.customValues[index] || "—"}</td>)}
              <td className={cellClass}>
                {editing && canEdit && <button className="button button-outline-dark event-calendar-row-button" type="submit" form={formId}>Save row</button>}
                {editing && canDelete && row.id && <form action={deleteInternalEvent} className="event-calendar-row-delete" onSubmit={(event) => { if (!window.confirm(`Delete ${row.title} and its attachments and linked responsibilities?`)) event.preventDefault(); }}>
                  <input type="hidden" name="id" value={row.id} />
                  <button className="admin-text-button" type="submit">Delete event</button>
                </form>}
                {editing && canEdit && <form id={formId} action={saveInternalEvent} className="hidden" encType="multipart/form-data">
                  {row.id && <input type="hidden" name="id" value={row.id} />}
                </form>}
                {editing && !row.id && <button className="admin-text-button" type="button" onClick={() => setRows((current) => current.filter((item) => item.clientKey !== row.clientKey))}>Remove draft</button>}
                {(!editing || (!canEdit && !canDelete)) && "—"}
              </td>
            </tr>;
          })}
          {!rows.length && <tr><td className={`${cellClass} text-center text-gray-500`} colSpan={16 + columns.length + (canDelete ? 1 : 0)}>No events yet. Switch to edit mode to add an event.</td></tr>}
        </tbody>
      </table>
    </div>
    <div className="admin-calendar-actions">
      {editing ? <>
        {canEdit && <>
          <button className="button button-outline-dark" type="button" onClick={addRow}>Add New Event</button>
          <form action={addCalendarColumn} className="event-calendar-add-column">
            <label htmlFor="calendar-column-title">New column</label>
            <input id="calendar-column-title" name="title" maxLength={60} placeholder="Column header" required />
            <button className="button button-outline-dark" type="submit">Add Column</button>
          </form>
        </>}
        <button className="button button-primary" type="button" onClick={() => setEditing(false)}>Finish editing</button>
      </> : (canEdit || canDelete) && <button className="button button-primary" type="button" onClick={() => setEditing(true)}>{canEdit ? "Edit Calendar" : "Manage Calendar"}</button>}
    </div>
  </div>;
}
