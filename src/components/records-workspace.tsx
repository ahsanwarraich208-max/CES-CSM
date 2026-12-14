import { prisma } from "@/lib/prisma";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import type { AttendanceEvent, AttendanceRecord, MeetingData, MeetingRecord, MemberOption } from "@/lib/records";
import { MeetingsEditor, AttendanceEditor } from "@/components/records-editors";

export async function RecordsWorkspace({ kind, canWrite, canDelete }: { kind: "meetings" | "attendance"; canWrite: boolean; canDelete: boolean }) {
  const access = await getAdminAccess();
  if (!hasPermission(access, `${kind}.read`)) return null;
  const roster = await prisma.member.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true, name: true, designation: true, role: true, program: true } });
  const members: MemberOption[] = roster.map((member) => ({ id: member.id, name: member.name, designation: member.designation || member.role, department: member.program || "" }));
  if (kind === "meetings") {
    const rows = await prisma.mediaSection.findMany({ where: { key: { startsWith: "MEETING_" }, NOT: { key: { startsWith: "MEETING_FILE_" } } }, orderBy: { updatedAt: "desc" }, take: 200 });
    const meetings: MeetingRecord[] = rows.flatMap((row) => {
      try { const data = JSON.parse(row.description) as MeetingData; if (!Array.isArray(data.memberIds) || !Array.isArray(data.files) || typeof data.date !== "string" || typeof data.notes !== "string") return []; return [{ id: row.key.slice("MEETING_".length), title: row.title, revision: row.updatedAt.toISOString(), ...data }]; } catch { return []; }
    });
    return <MeetingsEditor meetings={meetings} members={members} canWrite={canWrite} canDelete={canDelete} />;
  }
  const [publicEvents, internalEvents, saved] = await Promise.all([
    prisma.event.findMany({ select: { id: true, title: true, date: true, category: true }, orderBy: { date: "desc" } }),
    prisma.internalEvent.findMany({ select: { id: true, title: true, date: true, category: true }, orderBy: { date: "desc" } }),
    prisma.mediaSection.findMany({ where: { key: { startsWith: "ATTENDANCE_" } }, select: { key: true, description: true, updatedAt: true } }),
  ]);
  const events: AttendanceEvent[] = [...publicEvents.map((event) => ({ ref: `public:${event.id}`, title: event.title, date: event.date.toISOString().slice(0, 10), source: `${event.category} · Public` })), ...internalEvents.map((event) => ({ ref: `internal:${event.id}`, title: event.title, date: event.date.toISOString().slice(0, 10), source: `${event.category} · Internal` }))].sort((a, b) => b.date.localeCompare(a.date));
  const records: AttendanceRecord[] = saved.flatMap((row) => {
    const match = /^ATTENDANCE_(public|internal)_([a-f\d]{24})$/i.exec(row.key);
    if (!match) return [];
    try { const statuses = JSON.parse(row.description); if (!statuses || typeof statuses !== "object" || Array.isArray(statuses)) return []; return [{ eventRef: `${match[1]}:${match[2]}`, statuses, revision: row.updatedAt.toISOString() }]; } catch { return []; }
  });
  return <AttendanceEditor events={events} records={records} members={members} canWrite={canWrite} canDelete={canDelete} />;
}
