"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { resolveStagedFile } from "@/lib/staged-upload";
import type { MeetingData, AttendanceStatus } from "@/lib/records";

const idPattern = /^[a-f\d]{24}$/i;
const recordIdPattern = /^[a-f\d]{32}$/i;

function parseMeeting(value: string): MeetingData {
  try { const data = JSON.parse(value) as MeetingData; if (Array.isArray(data.memberIds) && Array.isArray(data.files) && typeof data.notes === "string" && typeof data.date === "string") return data; } catch { /* handled below */ }
  throw new Error("This meeting record is invalid. Contact the Super Admin.");
}

export async function saveMeeting(form: FormData) {
  await requirePermission("meetings.write");
  const id = String(form.get("id") || "");
  const revision = String(form.get("revision") || "");
  const title = String(form.get("title") || "").trim();
  const date = String(form.get("date") || "");
  const notes = String(form.get("notes") || "").trim();
  const memberIds = form.getAll("members").map(String);
  if ((id && !recordIdPattern.test(id)) || !title || title.length > 150 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T12:00:00Z`)) || notes.length > 20000 || memberIds.length > 500 || new Set(memberIds).size !== memberIds.length || memberIds.some((memberId) => !idPattern.test(memberId))) throw new Error("Please check the meeting details and attendee selection.");
  const existing = id ? await prisma.mediaSection.findUnique({ where: { key: `MEETING_${id}` } }) : null;
  if (id && (!existing || existing.updatedAt.toISOString() !== revision)) throw new Error("This meeting changed in another session. Reload before saving.");
  const prior = existing ? parseMeeting(existing.description) : { date: "", notes: "", memberIds: [], files: [] };
  const roster = await prisma.member.findMany({ where: { id: { in: memberIds } }, select: { id: true } });
  const allowed = new Set([...roster.map((member) => member.id), ...prior.memberIds]);
  if (memberIds.some((memberId) => !allowed.has(memberId))) throw new Error("A selected attendee is no longer in the roster.");
  const entries = form.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (entries.length + prior.files.length > 10) throw new Error("A meeting can have at most 10 reference files.");
  const attachments: Array<{ id: string; name: string; data: string }> = [];
  for (const entry of entries) {
    const file = await resolveStagedFile(entry);
    if (!file.size || file.size > 5 * 1024 * 1024 || !file.name || file.name.length > 255) throw new Error("Reference files must be 5 MB or smaller, with a name up to 255 characters.");
    const fileId = randomUUID().replace(/-/g, "");
    attachments.push({ id: fileId, name: file.name, data: Buffer.from(await file.arrayBuffer()).toString("base64") });
  }
  const meetingId = id || randomUUID().replace(/-/g, "");
  const data: MeetingData = { date, notes, memberIds, files: [...prior.files, ...attachments.map(({ id: fileId, name }) => ({ id: fileId, name }))] };
  await prisma.$transaction(async (tx) => {
    const current = await tx.mediaSection.findUnique({ where: { key: `MEETING_${meetingId}` } });
    if ((current?.updatedAt.toISOString() ?? "") !== revision) throw new Error("This meeting changed in another session. Reload before saving.");
    for (const file of attachments) await tx.mediaSection.create({ data: { key: `MEETING_FILE_${file.id}`, title: file.name, eyebrow: meetingId, description: file.data } });
    await tx.mediaSection.upsert({ where: { key: `MEETING_${meetingId}` }, create: { key: `MEETING_${meetingId}`, title, description: JSON.stringify(data) }, update: { title, description: JSON.stringify(data) } });
  });
  await recordAdminActivity(id ? "Edit meeting" : "Create meeting", title);
  revalidatePath("/admin");
}

export async function deleteMeeting(id: string, revision: string) {
  await requirePermission("meetings.delete");
  if (!recordIdPattern.test(id)) throw new Error("Invalid meeting.");
  await prisma.$transaction(async (tx) => {
    const record = await tx.mediaSection.findUnique({ where: { key: `MEETING_${id}` } });
    if (!record || record.updatedAt.toISOString() !== revision) throw new Error("This meeting changed or was removed. Reload first.");
    await tx.mediaSection.deleteMany({ where: { key: { startsWith: "MEETING_FILE_" }, eyebrow: id } });
    await tx.mediaSection.delete({ where: { key: `MEETING_${id}` } });
  });
  await recordAdminActivity("Delete meeting", id);
  revalidatePath("/admin");
}

export async function deleteMeetingFile(meetingId: string, fileId: string, revision: string) {
  await requirePermission("meetings.delete");
  if (!recordIdPattern.test(meetingId) || !recordIdPattern.test(fileId)) throw new Error("Invalid reference file.");
  await prisma.$transaction(async (tx) => {
    const record = await tx.mediaSection.findUnique({ where: { key: `MEETING_${meetingId}` } });
    if (!record || record.updatedAt.toISOString() !== revision) throw new Error("This meeting changed in another session. Reload first.");
    const data = parseMeeting(record.description);
    if (!data.files.some((file) => file.id === fileId)) throw new Error("This file is no longer attached to the meeting.");
    data.files = data.files.filter((file) => file.id !== fileId);
    await tx.mediaSection.update({ where: { key: `MEETING_${meetingId}` }, data: { description: JSON.stringify(data) } });
    await tx.mediaSection.deleteMany({ where: { key: `MEETING_FILE_${fileId}`, eyebrow: meetingId } });
  });
  await recordAdminActivity("Delete meeting reference", meetingId);
  revalidatePath("/admin");
}

export async function saveAttendance(eventRef: string, statuses: Record<string, AttendanceStatus>, revision: string | null) {
  await requirePermission("attendance.write");
  const match = /^(public|internal):([a-f\d]{24})$/i.exec(eventRef);
  if (!match || !statuses || typeof statuses !== "object" || Array.isArray(statuses) || Object.keys(statuses).length > 500 || Object.entries(statuses).some(([id, status]) => !idPattern.test(id) || !["present", "absent", "excused"].includes(status))) throw new Error("Invalid attendance details.");
  const [, type, eventId] = match;
  const event = type === "public" ? await prisma.event.findUnique({ where: { id: eventId }, select: { title: true } }) : await prisma.internalEvent.findUnique({ where: { id: eventId }, select: { title: true } });
  if (!event) throw new Error("This event no longer exists.");
  const memberIds = Object.keys(statuses);
  const members = await prisma.member.findMany({ where: { id: { in: memberIds } }, select: { id: true } });
  if (members.length !== memberIds.length) throw new Error("The roster changed. Refresh before saving attendance.");
  const key = `ATTENDANCE_${type}_${eventId}`;
  await prisma.$transaction(async (tx) => {
    const current = await tx.mediaSection.findUnique({ where: { key } });
    if ((current?.updatedAt.toISOString() ?? null) !== revision) throw new Error("Attendance changed in another session. Reload before saving.");
    let previous: Record<string, AttendanceStatus> = {};
    if (current) { try { previous = JSON.parse(current.description); } catch { throw new Error("The saved attendance record is invalid."); } }
    const allMembers = await tx.member.findMany({ select: { id: true } });
    const live = new Set(allMembers.map((member) => member.id));
    const archived = Object.fromEntries(Object.entries(previous).filter(([memberId]) => !live.has(memberId)));
    const description = JSON.stringify({ ...archived, ...statuses });
    await tx.mediaSection.upsert({ where: { key }, create: { key, title: event.title, description }, update: { title: event.title, description } });
  });
  await recordAdminActivity("Save event attendance", `${type}:${eventId} | ${event.title}`);
  revalidatePath("/admin");
}

export async function clearAttendance(eventRef: string, revision: string | null) {
  await requirePermission("attendance.delete");
  const match = /^(public|internal):([a-f\d]{24})$/i.exec(eventRef);
  if (!match || !revision) throw new Error("Invalid attendance record.");
  const key = `ATTENDANCE_${match[1]}_${match[2]}`;
  const record = await prisma.mediaSection.findUnique({ where: { key } });
  if (!record || record.updatedAt.toISOString() !== revision) throw new Error("Attendance changed in another session. Reload first.");
  const result = await prisma.mediaSection.deleteMany({ where: { key, updatedAt: record.updatedAt } });
  if (!result.count) throw new Error("Attendance changed in another session. Reload first.");
  await recordAdminActivity("Clear event attendance", eventRef);
  revalidatePath("/admin");
}
