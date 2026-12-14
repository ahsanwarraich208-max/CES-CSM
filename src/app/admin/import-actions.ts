"use server";

import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";

type ImportPayload = { mode: "add" | "replace"; headers: string[]; rows: string[][]; eventRef?: string };
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const calendarFields: Record<string, string[]> = {
  title: ["eventname", "eventtitle", "title", "event"], date: ["date", "eventdate"], venue: ["venue", "location"], time: ["time", "eventtime"], category: ["category", "eventcategory", "type"], participantCount: ["participantscount", "participantcount", "totalparticipants"], maleParticipants: ["maleparticipantsnames", "maleparticipants"], femaleParticipants: ["femaleparticipantsnames", "femaleparticipants"], budget: ["budget", "totalbudget"], expenses: ["expenses", "totalexpenses"], shortDescription: ["shortdescription"], detailedDescription: ["detaileddescription", "fulldescription", "description"], guests: ["guests", "speakers"], comingSoon: ["comingsoon"], executed: ["executed", "eventexecuted", "completed"],
};
const responsibilityFields: Record<string, string[]> = { memberName: ["name", "membername", "studentname"], rollNumber: ["rollno", "rollnumber", "studentid", "roll"], designation: ["designation", "role", "position"], department: ["department", "program", "departmentprogram"], duty: ["responsibility", "responsibilities", "assignedresponsibility", "duty", "roleduty", "roleandresponsibility"] };
function parsePayload(raw: unknown): ImportPayload {
  if (!raw || typeof raw !== "object") throw new Error("Invalid import data.");
  const data = raw as ImportPayload;
  if ((data.mode !== "add" && data.mode !== "replace") || !Array.isArray(data.headers) || !Array.isArray(data.rows) || !data.headers.length || data.headers.length > 60 || !data.rows.length || data.rows.length > 500) throw new Error("Use a sheet with 1-60 columns and 1-500 data rows.");
  if (data.headers.some((h) => typeof h !== "string" || !h.trim() || !normalize(h) || h.length > 60)) throw new Error("Every column needs a heading of at most 60 characters.");
  if (new Set(data.headers.map(normalize)).size !== data.headers.length) throw new Error("Column headings must be unique.");
  if (data.rows.some((row) => !Array.isArray(row) || row.length !== data.headers.length || row.some((cell) => typeof cell !== "string" || cell.length > 10000))) throw new Error("Some rows or cell values are invalid or too long.");
  return data;
}
function mapping(headers: string[], fields: Record<string, string[]>) {
  const matched = new Map<string, number>(); const extra: Array<{ title: string; index: number }> = [];
  headers.forEach((header, index) => { const key = Object.keys(fields).find((field) => fields[field].includes(normalize(header))); if (!key) extra.push({ title: header.trim(), index }); else { if (matched.has(key)) throw new Error(`Multiple columns map to ${key}. Rename one before importing.`); matched.set(key, index); } });
  return { matched, extra };
}
function cell(row: string[], index?: number) { return index === undefined ? "" : row[index].trim(); }
function amount(text: string, label: string, row: number) { if (!text) return null; const number = Number(text.replace(/,/g, "")); if (!Number.isFinite(number) || number < 0) throw new Error(`Row ${row}: ${label} must be a non-negative number.`); return number; }
function split(text: string) { return text.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean); }
export async function importCalendar(raw: unknown) {
  await requirePermission("calendar.write"); const data = parsePayload(raw); if (data.mode === "replace") await requirePermission("calendar.delete");
  const { matched, extra } = mapping(data.headers, calendarFields); if (!matched.has("title") || !matched.has("date")) throw new Error("Calendar import requires Event Name and Date columns.");
  const entries = data.rows.map((row, index) => {
    const get = (name: string) => cell(row, matched.get(name)); const title = get("title"), date = get("date");
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Row ${index + 2}: event name and a date in YYYY-MM-DD format are required.`);
    const eventDate = new Date(`${date}T12:00:00.000Z`); if (Number.isNaN(eventDate.getTime()) || eventDate.toISOString().slice(0,10) !== date) throw new Error(`Row ${index + 2}: invalid date.`);
    const category = get("category").toUpperCase() || "CES"; if (category !== "CES" && category !== "CSM") throw new Error(`Row ${index + 2}: category must be CES or CSM.`);
    const participantCount = amount(get("participantCount"), "participant count", index + 2) ?? 0; if (!Number.isInteger(participantCount)) throw new Error(`Row ${index + 2}: participant count must be a whole number.`);
    const coming = get("comingSoon").toLowerCase(); if (coming && !["yes", "no", "true", "false", "1", "0"].includes(coming)) throw new Error(`Row ${index + 2}: Coming Soon must be Yes or No.`);
    const executed = get("executed").toLowerCase(); if (executed && !["yes", "no", "true", "false", "1", "0"].includes(executed)) throw new Error(`Row ${index + 2}: Executed must be Yes or No.`);
    return { title, date: eventDate, venue: get("venue"), time: get("time"), category, participantCount, maleParticipants: split(get("maleParticipants")), femaleParticipants: split(get("femaleParticipants")), budget: amount(get("budget"), "budget", index + 2), expenses: amount(get("expenses"), "expenses", index + 2), shortDescription: get("shortDescription"), detailedDescription: get("detailedDescription"), guests: split(get("guests")), comingSoon: ["yes", "true", "1"].includes(coming), executed: ["yes", "true", "1"].includes(executed), row };
  });
  await prisma.$transaction(async (tx) => {
    const columns = await tx.eventCalendarColumn.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] });
    const additions = extra.filter((item) => !columns.some((col) => normalize(col.title) === normalize(item.title)));
    if (new Set([...columns.map((col) => normalize(col.title)), ...additions.map((item) => normalize(item.title))]).size !== columns.length + additions.length) throw new Error("Custom column names conflict.");
    if (data.mode === "replace") {
      const linked = await tx.eventResponsibility.count({ where: { eventType: "INTERNAL", eventId: { in: (await tx.internalEvent.findMany({ select: { id: true } })).map((event) => event.id) } } });
      if (linked) throw new Error("Replace is blocked because internal events have responsibility records. Remove or reassign those records first; Add mode preserves them.");
      await tx.mediaSection.deleteMany({ where: { key: { startsWith: "CALENDAR_REFERENCE_" } } });
      await tx.internalEvent.deleteMany();
    }
    for (const [index, addition] of additions.entries()) await tx.eventCalendarColumn.create({ data: { title: addition.title, order: columns.length + index } });
    if (data.mode === "add" && additions.length) { const current = await tx.internalEvent.findMany({ select: { id: true, customValues: true } }); for (const event of current) await tx.internalEvent.update({ where: { id: event.id }, data: { customValues: [...columns.map((_, index) => event.customValues[index] ?? ""), ...additions.map(() => "")] } }); }
    const all = [...columns.map((col) => col.title), ...additions.map((item) => item.title)];
    const createdIds: string[] = [];
    for (const entry of entries) { const { row, ...event } = entry; const created = await tx.internalEvent.create({ data: { ...event, customValues: all.map((title) => { const match = extra.find((item) => normalize(item.title) === normalize(title)); return match ? cell(row, match.index) : ""; }) }, select: { id: true } }); createdIds.push(created.id); }
    const savedCount = await tx.internalEvent.count({ where: { id: { in: createdIds } } });
    if (savedCount !== entries.length) throw new Error("The imported events could not be verified; no changes were saved.");
  }, { timeout: 60000 });
  await recordAdminActivity("Import calendar", `${data.mode}: ${entries.length} events`);
  revalidatePath("/admin"); return { message: `Imported ${entries.length} calendar events.`, count: entries.length };
}
export async function importResponsibilities(raw: unknown) {
  await requirePermission("responsibilities.write"); const data = parsePayload(raw); if (data.mode === "replace") await requirePermission("responsibilities.delete");
  if (!data.eventRef || !/^(PUBLIC|INTERNAL):[a-f\d]{24}$/i.test(data.eventRef)) throw new Error("Select an event.");
  const [eventType, eventId] = data.eventRef.split(":"); const { matched, extra } = mapping(data.headers, responsibilityFields); if (!matched.has("memberName") || !matched.has("duty")) throw new Error("Responsibilities import requires Name and Responsibility columns.");
  const entries = data.rows.map((row, index) => { const get = (name: string) => cell(row, matched.get(name)); const memberName = get("memberName"), duty = get("duty"); if (!memberName || !duty) throw new Error(`Row ${index + 2}: name and responsibility are required.`); return { memberName, duty, rollNumber: get("rollNumber"), designation: get("designation"), department: get("department"), extraFields: extra.map((item) => ({ title: item.title, value: cell(row, item.index) })) }; });
  await prisma.$transaction(async (tx) => { const event = eventType === "PUBLIC" ? await tx.event.findUnique({ where: { id: eventId }, select: { title: true } }) : await tx.internalEvent.findUnique({ where: { id: eventId }, select: { title: true } }); if (!event) throw new Error("The selected event no longer exists.");
    if (data.mode === "replace") { await tx.eventResponsibility.deleteMany({ where: { eventType, eventId, hasFile: false } }); if (eventType === "PUBLIC") await tx.responsibility.deleteMany({ where: { eventId } }); }
    for (const entry of entries) await tx.eventResponsibility.create({ data: { ...entry, eventType, eventId, eventTitle: event.title, hasFile: false } });
  }, { timeout: 60000 });
  await recordAdminActivity("Import responsibilities", `${eventType}:${eventId}; ${data.mode}; ${entries.length} assignments`);
  revalidatePath("/admin"); revalidatePath(`/admin/responsibilities/${eventType.toLowerCase()}/${eventId}`); return { message: `Imported ${entries.length} assignments.` };
}

export async function updateResponsibilityDetails(formData: FormData) {
  await requirePermission("responsibilities.write");
  const id = String(formData.get("id") ?? ""), eventType = String(formData.get("eventType") ?? ""), eventId = String(formData.get("eventId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(id) || !/^[a-f\d]{24}$/i.test(eventId) || !["PUBLIC", "INTERNAL"].includes(eventType)) throw new Error("Invalid assignment.");
  const memberName = String(formData.get("memberName") ?? "").trim(), duty = String(formData.get("duty") ?? "").trim();
  if (!memberName || !duty || memberName.length > 500 || duty.length > 10000) throw new Error("Enter a name and responsibility.");
  const read = (key: string) => { const text = String(formData.get(key) ?? "").trim(); if (text.length > 500) throw new Error("A field is too long."); return text; };
  const updated = await prisma.eventResponsibility.updateMany({ where: { id, eventType, eventId, hasFile: false }, data: { memberName, duty, rollNumber: read("rollNumber"), designation: read("designation"), department: read("department") } });
  if (!updated.count) throw new Error("Assignment not found.");
  await recordAdminActivity("Update responsibility", formData);
  revalidatePath("/admin"); revalidatePath(`/admin/responsibilities/${eventType.toLowerCase()}/${eventId}`);
}
