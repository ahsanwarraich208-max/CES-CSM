export type MemberOption = { id: string; name: string; designation: string; department: string };
export type MeetingFile = { id: string; name: string };
export type MeetingData = { date: string; notes: string; memberIds: string[]; files: MeetingFile[] };
export type MeetingRecord = MeetingData & { id: string; title: string; revision: string };
export type AttendanceStatus = "present" | "absent" | "excused";
export type AttendanceRecord = { eventRef: string; statuses: Record<string, AttendanceStatus>; revision: string | null };
export type AttendanceEvent = { ref: string; title: string; date: string; source: string };
