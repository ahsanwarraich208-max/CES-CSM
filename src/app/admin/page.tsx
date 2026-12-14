import { DeleteAdminButton } from "@/components/delete-admin-button";
import { ApplicationBadge } from "@/components/application-badge";
import { AdminRefresh } from "@/components/admin-refresh";
import { unreadApplicationCount } from "@/lib/application-notifications";
import { markApplicationsSeen } from "./notification-actions";
import { ExcelResources } from "@/components/excel-resources";
import { ResponsibilityEventList } from "@/components/responsibility-event-list";
import { MediaLayoutFields } from "@/components/media-layout-fields";
import { parseMediaLayout } from "@/lib/media-layout";
import { ReorderList, TeamOrder } from "@/components/admin-order";
import { canonicalTeam, getTeams } from "@/lib/team-groups";
import { ExcelImport } from "@/components/excel-import";
import { CalendarDays, CalendarRange, Images, Image as ImageIcon, Trophy, Clock3, UsersRound, Inbox, ListChecks, FileSpreadsheet, ShieldCheck, LayoutDashboard, ArrowRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RecordsWorkspace } from "@/components/records-workspace";
import { AdminEventForm } from "@/components/admin-event-form";
import { AdminEventCalendar, type CalendarEventRow } from "@/components/admin-event-calendar";
import { AdminMediaManager } from "@/components/admin-media-manager";
import { AdminLogout } from "@/components/admin-logout";
import { MemberPortrait, TimetableEditor } from "@/components/admin-cms-editors";
import { SearchableSelect } from "@/components/searchable-select";
import { getEvents } from "@/lib/events";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { getAdminAccess, hasPermission, permissions, type Permission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { publicMediaUrl } from "@/lib/public-media-url";
import {
  createComingSoonEvent,
  changeSuperAdminPassword,
  deleteEvent,
  deleteGalleryItem,
  deleteHomeStat,
  deleteMember,
  saveGalleryItem,
  saveHomeStorySection,
  saveHomeStat,
  saveAdminAccount,
  saveEventResponsibility,
  saveMember,
} from "./actions";

export const metadata = { title: "Society CMS" };
export const dynamic = "force-dynamic";

const sections: Array<[string, string, Permission]> = [
  ["events", "Website Event Editor", "events.read"],
  ["calendar", "Event Calendar", "calendar.read"],
  ["content", "Home & Gallery", "gallery.read"],
  ["home-media", "Home Page Media", "media.read"],
  ["about-media", "About Page Media", "media.read"],
  ["achievements-media", "Achievements Media", "media.read"],
  ["timetable", "Timetable", "timetable.read"],
  ["members", "Team Roster", "team.read"],
  ["applications", "Applications", "applications.read"],
  ["responsibilities", "Responsibilities", "responsibilities.read"],
  ["meetings", "Meetings", "meetings.read"],
  ["attendance", "Quick Attendance", "attendance.read"],
  ["finance", "Finance", "finance.read"],
  ["sponsors", "Sponsorships", "sponsors.read"],
  ["graphics", "Graphic posts", "graphics.read"],
  ["resources", "Excel resources", "events.read"],
] as const;


const sectionIcons: Record<string, typeof CalendarDays> = { events: CalendarDays, calendar: CalendarRange, content: Images, "home-media": ImageIcon, "about-media": ImageIcon, "achievements-media": Trophy, timetable: Clock3, members: UsersRound, applications: Inbox, responsibilities: ListChecks, resources: FileSpreadsheet, admins: ShieldCheck };

const permissionModuleNames: Record<string, string> = {
  timetable: "Timetable", calendar: "Event Calendar", events: "Website Events", team: "Team Roster",
  gallery: "Home & Gallery", media: "Page Media", applications: "Applications", responsibilities: "Responsibilities",
  finance: "Finance", sponsors: "Sponsorships", graphics: "Graphic Posts",
  meetings: "Meetings", attendance: "Quick Attendance",
};
const permissionGroups = Object.entries(permissionModuleNames).map(([key, label]) => ({ key, label, permissions: permissions.filter((permission) => permission.startsWith(`${key}.`)) }));
const permissionActions = [{ key: "read", label: "Read" }, { key: "write", label: "Add / edit" }, { key: "delete", label: "Delete" }] as const;

const timetableDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const timetableTimeSlots = ["8:00 – 9:30", "9:30 – 11:00", "11:00 – 12:30", "12:30 – 2:00", "2:15 – 3:45", "3:45 – 5:15"];

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const access = await getAdminAccess();
  if (!access) redirect("/login");

  const { status, count, tab, editMember, editStat, editGallery, editAdmin, editMedia, editResponsibility, query } = await searchParams;
  const visibleSections = sections.filter(([key, , permission]) => key === "resources" ? (["events.read", "calendar.read", "responsibilities.read", "finance.read", "sponsors.read"] as Permission[]).some((item) => hasPermission(access, item)) : hasPermission(access, permission));
  if (access.isSuperAdmin) visibleSections.push(["admins", "Admin Accounts", "events.read"], ["activity", "Activity Log", "events.read"]);
  const activeTab = typeof tab === "string" && visibleSections.some(([key]) => key === tab) ? tab : visibleSections[0]?.[0] ?? "none";
  const events = ["events", "responsibilities", "finance", "sponsors", "graphics", "resources"].includes(activeTab) && (hasPermission(access, "events.read") || hasPermission(access, "responsibilities.read") || hasPermission(access, "finance.read") || hasPermission(access, "sponsors.read") || hasPermission(access, "graphics.read"))
    ? await getEvents()
    : [];
  const databaseReady = isDatabaseConfigured();
  let members: Awaited<ReturnType<typeof prisma.member.findMany>> = [];
  let homeStats: Awaited<ReturnType<typeof prisma.homeStat.findMany>> = [];
  let galleryItems: Awaited<ReturnType<typeof prisma.galleryItem.findMany>> = [];
  let pageMedia: Awaited<ReturnType<typeof prisma.media.findMany>> = [];
  let homeStorySection = {
    eyebrow: "Stories that bring us closer",
    title: "See community in motion.",
    description: "Meet the people, ideas, and shared experiences that make campus feel more connected.",
  };
  let applications: Awaited<ReturnType<typeof prisma.submission.findMany>> = [];
  let responsibilities: Array<{
    id: string; eventType: string; eventId: string; eventTitle: string; memberId: string | null;
    memberName: string; department: string | null; rollNumber: string; designation: string | null; duty: string; fileName: string | null; fileType: string | null;
    hasFile: boolean; createdAt: Date;
  }> = [];
  let existingResponsibilities: Array<{
    id: string; eventId: string; memberName: string; roleDuty: string; attendance: string;
    taskCompleted: string; remarks: string; event: { id: string; title: string };
  }> = [];
  let timetableSlots: Awaited<ReturnType<typeof prisma.timetableSlot.findMany>> = [];
  let internalEvents: Array<Omit<CalendarEventRow, "date" | "executed" | "referenceFileName"> & { executed: boolean | null; date: Date; createdAt: Date; updatedAt: Date }> = [];
  let calendarColumns: Array<{ id: string; title: string; order: number }> = [];
  let admins: Array<{ id: string; username: string; role: string; permissions: string[] }> = [];
  let unreadApplications = 0;
  let activityLog: Array<{ id: string; title: string; eyebrow: string; description: string; createdAt: Date }> = [];
  if (databaseReady) {
    if ((activeTab === "members" && hasPermission(access, "team.read")) || (activeTab === "responsibilities" && hasPermission(access, "responsibilities.read"))) {
      members = await prisma.member.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] });
    }
    if (activeTab === "content" && hasPermission(access, "gallery.read")) {
      homeStats = await prisma.homeStat.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
      galleryItems = await prisma.galleryItem.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] });
    }
    if (["home-media", "about-media", "achievements-media"].includes(activeTab) && hasPermission(access, "media.read")) {
      pageMedia = await prisma.media.findMany({
        where: { category: { in: ["HOME", "ABOUT", "ACHIEVEMENTS"] } },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      });
      const savedStorySection = await prisma.mediaSection.findUnique({ where: { key: "HOME_STORIES" } });
      if (savedStorySection) homeStorySection = savedStorySection;
    }
    if (hasPermission(access, "applications.read")) {
      if (activeTab === "applications") applications = await prisma.submission.findMany({ where: { type: "MEMBERSHIP" }, orderBy: { createdAt: "desc" }, take: 200 });
      unreadApplications = await unreadApplicationCount(access.username);
    }
    if (activeTab === "responsibilities" && hasPermission(access, "responsibilities.read")) {
      responsibilities = await prisma.eventResponsibility.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true, eventType: true, eventId: true, eventTitle: true, memberId: true, memberName: true,
          department: true, rollNumber: true, designation: true, duty: true,
          fileName: true, fileType: true, hasFile: true, createdAt: true,
        },
      });
      existingResponsibilities = await prisma.responsibility.findMany({
        where: { OR: [{ memberName: { not: "" } }, { roleDuty: { not: "" } }] },
        include: { event: { select: { id: true, title: true } } },
        orderBy: { createdAt: "desc" },
      });
    }
    if ((activeTab === "timetable" || activeTab === visibleSections[0]?.[0]) && hasPermission(access, "timetable.read")) timetableSlots = await prisma.timetableSlot.findMany();
    if (["calendar", "responsibilities", "finance", "sponsors", "graphics", "resources"].includes(activeTab) && (hasPermission(access, "calendar.read") || hasPermission(access, "responsibilities.read") || hasPermission(access, "finance.read") || hasPermission(access, "sponsors.read") || hasPermission(access, "graphics.read"))) {
      internalEvents = await prisma.internalEvent.findMany({
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        select: {
          id: true, title: true, date: true, venue: true, time: true, category: true,
          participantCount: true, maleParticipants: true, femaleParticipants: true,
          budget: true, expenses: true, budgetFileName: true, budgetFileType: true,
          expensesFileName: true, expensesFileType: true, shortDescription: true,
          detailedDescription: true, guests: true, customValues: true, comingSoon: true, executed: true, createdAt: true, updatedAt: true,
        },
      });
    }
    if (activeTab === "calendar" && hasPermission(access, "calendar.read")) {
      calendarColumns = await prisma.eventCalendarColumn.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] });
    }
    if (access.isSuperAdmin) {
      if (tab === "activity") activityLog = await prisma.mediaSection.findMany({ where: { key: { startsWith: "AUDIT_" } }, orderBy: { createdAt: "desc" }, take: 200, select: { id: true, title: true, eyebrow: true, description: true, createdAt: true } });
      if (activeTab === "admins") admins = await prisma.user.findMany({
        where: { role: { not: "SUPER_ADMIN" }, username: { not: "superadmin" } },
        orderBy: { username: "asc" },
        select: { id: true, username: true, role: true, permissions: true },
      });
    }
  }
  const calendarReferences = databaseReady && activeTab === "calendar" && hasPermission(access, "calendar.read") ? await prisma.mediaSection.findMany({ where: { key: { in: internalEvents.map((event) => `CALENDAR_REFERENCE_${event.id}`) } }, select: { key: true, title: true } }) : [];
  const referenceNames = new Map(calendarReferences.map((file) => [file.key, file.title]));
  const layoutRecords = ["content", "members", "home-media", "about-media", "achievements-media"].includes(activeTab) && (hasPermission(access, "gallery.read") || hasPermission(access, "media.read") || hasPermission(access, "team.read")) ? await prisma.mediaSection.findMany({ where: { OR: [{ key: { startsWith: "GRID_GALLERY_" } }, { key: { startsWith: "GRID_MEDIA_" } }, { key: { startsWith: "GRID_MEMBER_" } }] }, select: { key: true, description: true } }) : [];
  const layouts = Object.fromEntries(layoutRecords.map((record) => [record.key, parseMediaLayout(record.description)]));
  const teamConfig = activeTab === "members" && hasPermission(access, "team.read") ? await prisma.mediaSection.findUnique({ where: { key: "TEAM_GROUPS" }, select: { description: true } }) : null;
  const teamNames = getTeams(teamConfig?.description, members.map((member) => member.group));
  const editingMember = typeof editMember === "string" ? members.find((member) => member.id === editMember) : undefined;
  const editingMemberGroup = editingMember
    ? ({
      Supervisor: "Supervisors", Executive: "CoreTeam", ExecutiveMember: "ExecutiveTeam",
      CoreBody: "CoreTeam", Executives: "ExecutiveTeam", General: "ExecutiveTeam",
    } as Record<string, string>)[editingMember.group] ?? editingMember.group
    : "ExecutiveTeam";
  const editingStat = typeof editStat === "string" ? homeStats.find((stat) => stat.id === editStat) : undefined;
  const editingGalleryItem = typeof editGallery === "string" ? galleryItems.find((item) => item.id === editGallery) : undefined;
  const editingAdmin = typeof editAdmin === "string" ? admins.find((admin) => admin.id === editAdmin) : undefined;
  const editingMedia = typeof editMedia === "string" ? pageMedia.find((item) => item.id === editMedia) : undefined;
  const editingResponsibility = typeof editResponsibility === "string"
    ? responsibilities.find((row) => row.id === editResponsibility && !row.hasFile)
    : undefined;
  const memberQuery = typeof query === "string" ? query.trim().toLocaleLowerCase() : "";
  const visibleMembers = memberQuery
    ? members.filter((member) => [member.name, member.program, member.designation, member.role, member.rollNumber]
      .some((value) => value?.toLocaleLowerCase().includes(memberQuery)))
    : members;
  const responsibilityRows = [
    ...responsibilities.map((row) => {
      const member = members.find((item) => item.id === row.memberId || item.name === row.memberName);
      return {
        id: row.id,
        key: `assignment-${row.id}`,
        eventRef: `${row.eventType}:${row.eventId}`,
        memberId: row.memberId ?? member?.id ?? "",
        memberName: row.hasFile ? "" : row.memberName,
        department: row.department || member?.program || "",
        rollNumber: row.rollNumber || member?.rollNumber || "",
        designation: row.designation || member?.designation || member?.role || "",
        duty: row.duty,
        fileName: row.fileName,
        hasFile: row.hasFile,
        legacy: false,
      };
    }),
    ...existingResponsibilities.map((row) => {
      const member = members.find((item) => item.name === row.memberName);
      return {
        id: row.id,
        key: `legacy-${row.id}`,
        eventRef: `PUBLIC:${row.eventId}`,
        memberId: member?.id ?? "",
        memberName: row.memberName,
        department: member?.program ?? "",
        rollNumber: member?.rollNumber ?? "",
        designation: member?.designation || member?.role || "",
        duty: row.roleDuty,
        fileName: null,
        hasFile: false,
        legacy: true,
      };
    }),
  ];
  const responsibilityEvents = [
    ...events.map((event) => ({ ref: `PUBLIC:${event.id}`, title: event.title, date: event.date, category: `${event.category} · Public` })),
    ...internalEvents.map((event) => ({ ref: `INTERNAL:${event.id}`, title: event.title, date: event.date.toISOString().slice(0, 10), category: `${event.category} · Internal` })),
  ];
  const timetable = timetableTimeSlots.flatMap((timeSlot) =>
    timetableDays.map((day) => {
      const saved = timetableSlots.find((slot) => slot.timeSlot === timeSlot && slot.day === day);
      return { timeSlot, day, heads: saved?.heads.length ? saved.heads : ["None"], execs: saved?.execs.length ? saved.execs : ["None"] };
    }),
  );
  const timetableCellMap = new Map(timetable.map((slot) => [`${slot.timeSlot}|${slot.day}`, slot]));

  return <section className="admin-page"><div className="container">
    <div className="admin-top"><div><span className="admin-top-label"><LayoutDashboard size={15} /> CES / CSM WORKSPACE</span><h1>Society CMS</h1><p>Welcome back, <strong>{access.username}</strong>{access.isSuperAdmin ? " / Super Admin" : ""}</p></div><div className="admin-top-actions"><Link href="/" className="admin-view-site">View website <ArrowRight size={15} /></Link><AdminLogout /></div></div>
    {!databaseReady && <div className="admin-notice">Demo mode is active. Connect MongoDB Atlas and push the Prisma schema to publish and persist updates.</div>}
    {status === "saved" && <div className="admin-notice" role="status">Changes saved successfully.</div>}
    {status === "imported" && activeTab === "calendar" && <div className="admin-notice" role="status">Import complete. {typeof count === "string" && /^\d+$/.test(count) ? `${count} calendar events were saved.` : "Calendar events were saved."} The table below shows the latest records.</div>}
    {status === "deleted" && <div className="admin-notice" role="status">Record deleted.</div>}
    {status === "not-found" && <div className="admin-notice" role="status">That responsibility was already removed or could not be found.</div>}
    {hasPermission(access, "timetable.read") && activeTab === visibleSections[0]?.[0] && <section className="admin-panel admin-quick-timetable">
      <div className="admin-section-heading"><div><span className="eyebrow">Read-only overview</span><h2>Quick Timetable View</h2></div></div>
      <div className="admin-table-wrap cms-table-scroll timetable-quick-scroll" tabIndex={0} role="region" aria-label="Scrollable timetable"><table className="admin-table timetable-quick-table w-full border border-gray-300"><thead className="bg-blue-50"><tr><th className="border border-gray-300 p-3" scope="col">Time Slot</th>{timetableDays.map((day) => <th className="border border-gray-300 p-3" scope="col" key={day}>{day}</th>)}</tr></thead><tbody>
        {timetableTimeSlots.map((timeSlot) => <tr className="odd:bg-gray-50" key={timeSlot}><th className="border border-gray-300 p-3 text-left" scope="row">{timeSlot}</th>{timetableDays.map((day) => {
          const slot = timetableCellMap.get(`${timeSlot}|${day}`);
          const displayName = (name: string) => name === "Amna Manzoor Manzoor" ? "Amna Manzoor" : name === "Alina Content Writer" ? "Alina" : name;
          return <td className="border border-gray-300 p-3 align-top" key={day}>
            <div className="timetable-quick-role"><strong>Heads:</strong><div>{(slot?.heads ?? ["None"]).map((name, index) => <span className="timetable-quick-head" key={`${name}-${index}`}>{displayName(name)}</span>)}</div></div>
            <div className="timetable-quick-role"><strong>Execs:</strong><div>{(slot?.execs ?? ["None"]).map((name, index) => <span className="timetable-quick-exec" key={`${name}-${index}`}>{displayName(name)}</span>)}</div></div>
          </td>;
        })}</tr>)}
      </tbody></table></div>
      <div className="admin-calendar-actions">{hasPermission(access, "timetable.write")
        ? <Link className="button button-primary" href="/admin?tab=timetable">Edit Timetable</Link>
        : <Link className="button button-outline-dark" href="/admin?tab=timetable">View Timetable</Link>}</div>
    </section>}
    <div className="admin-shell">
      <nav className="admin-sidebar" aria-label="Admin sections">
        <span className="admin-sidebar-title">Workspace</span>
        {visibleSections.map(([key, label]) => { const Icon = sectionIcons[key] ?? LayoutDashboard; return <Link className={activeTab === key ? "active" : ""} aria-current={activeTab === key ? "page" : undefined} href={`/admin?tab=${key}`} key={key}><Icon size={17} aria-hidden="true" /><span>{label}</span>{key === "applications" && <ApplicationBadge initialCount={unreadApplications} />}</Link>; })}
      </nav>
      <div className="admin-workspace"><div className="admin-workspace-context"><span>WORKSPACE</span><span aria-hidden="true">/</span><strong>{visibleSections.find(([key]) => key === activeTab)?.[1] ?? "Overview"}</strong><AdminRefresh /></div>
        {!visibleSections.length && <p className="admin-notice">Your account has not been granted access to any admin modules. Contact the Super Admin.</p>}
        {(activeTab === "meetings" || activeTab === "attendance") && <RecordsWorkspace kind={activeTab} canWrite={hasPermission(access, `${activeTab}.write`)} canDelete={hasPermission(access, `${activeTab}.delete`)} />}
        {activeTab === "events" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Public website</span><h2>Website Event Editor</h2><p>Manage events shown on the public website. Internal calendar records are kept separate.</p></div><span className="cms-count">{events.length} events</span></div>
          {databaseReady ? <>
            <div className="admin-grid">
              <div className="admin-list">
                <h3>Current events</h3>
                {events.map((event) => <article className="admin-event" key={event.id}>
                  <div><strong>{event.title}</strong><span>{event.category} · {event.date}{event.comingSoon ? " · Coming soon" : ""}</span></div>
                  {(hasPermission(access, "events.write") || hasPermission(access, "events.delete")) && <div className="admin-event-actions">
                    {hasPermission(access, "events.write") && <Link href={`/admin/events/${event.id}/edit`}>Edit</Link>}
                    {hasPermission(access, "events.delete") && <form action={deleteEvent}><input type="hidden" name="id" value={event.id} /><button type="submit">Delete</button></form>}
                  </div>}
                </article>)}
              </div>
              {hasPermission(access, "events.write") && <details className="form-card quick-event-card">
                <summary><span><strong>Quick upcoming event</strong><small>Add a short listing without full details yet.</small></span><span className="quick-event-toggle">+</span></summary>
                <form action={createComingSoonEvent} className="form-grid">
                  <div className="field field-full"><label htmlFor="quick-event-title">Event name *</label><input id="quick-event-title" name="title" required /></div>
                  <div className="field"><label htmlFor="quick-event-date">Date *</label><input id="quick-event-date" name="date" type="date" required /></div>
                  <div className="field"><label htmlFor="quick-event-category">Category</label><select id="quick-event-category" name="category"><option value="CES">CES</option><option value="CSM">CSM</option></select></div>
                  <div className="field"><label htmlFor="quick-event-venue">Venue</label><input id="quick-event-venue" name="venue" /></div>
                  <div className="field"><label htmlFor="quick-event-time">Time</label><input id="quick-event-time" name="time" /></div>
                  <button className="button button-primary field-full" type="submit">Publish as Coming Soon</button>
                </form>
              </details>}
            </div>
            {hasPermission(access, "events.write") && <AdminEventForm />}
          </> : <div className="form-card"><h2>Connect MongoDB Atlas</h2><p>Connect the database to publish events and manage the society website.</p></div>}
        </section>}

        {activeTab === "calendar" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Internal society records</span><h2>Event Calendar</h2><p>These events and attachments are private to admins and never publish to the public Events page.</p></div><span className="cms-count">{internalEvents.length} internal events</span></div>
          {databaseReady ? <>
            {hasPermission(access, "calendar.write") && <ExcelImport kind="calendar" canReplace={hasPermission(access, "calendar.delete")} />}
            <AdminEventCalendar key={`${internalEvents.map((event) => `${event.id}:${event.updatedAt.toISOString()}`).join(",")}-${calendarColumns.map((column) => column.id).join(",")}`}
              events={internalEvents.map((event) => ({
                id: event.id,
                title: event.title,
                date: event.date.toISOString().slice(0, 10),
                venue: event.venue,
                time: event.time,
                category: event.category,
                participantCount: event.participantCount,
                maleParticipants: event.maleParticipants,
                femaleParticipants: event.femaleParticipants,
                budget: event.budget,
                expenses: event.expenses,
                budgetFileName: event.budgetFileName,
                expensesFileName: event.expensesFileName,
                referenceFileName: referenceNames.get(`CALENDAR_REFERENCE_${event.id}`) ?? null,
                shortDescription: event.shortDescription,
                detailedDescription: event.detailedDescription,
                guests: event.guests,
                customValues: event.customValues,
                comingSoon: event.comingSoon,
                executed: event.executed ?? false,
              }))}
              columns={calendarColumns}
              canEdit={hasPermission(access, "calendar.write")}
              canDelete={hasPermission(access, "calendar.delete")}
            />
          </> : <p>Connect MongoDB Atlas to manage the internal Event Calendar.</p>}
        </section>}

        {activeTab === "content" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Homepage and media</span><h2>Home &amp; Gallery</h2><p>Edit the homepage impact statistics and the public gallery without changing code.</p></div></div>
          {databaseReady ? <>
            {hasPermission(access, "gallery.write") && <ReorderList kind="gallery" items={galleryItems.map((item) => ({ id: item.id, label: item.title }))} />}
            <section className="admin-content-block">
              <div className="admin-section-heading"><div><h3>Homepage statistics</h3><p>These values appear in the homepage impact strip.</p></div><span className="cms-count">{homeStats.length} stats</span></div>
              {hasPermission(access, "gallery.write") && <form action={saveHomeStat} className="form-card admin-inline-form">
                <h3>{editingStat ? `Edit statistic: ${editingStat.label}` : "Add a statistic"}</h3>
                {editingStat && <input type="hidden" name="id" value={editingStat.id} />}
                <div className="form-grid">
                  <div className="field"><label htmlFor="stat-value">Value *</label><input id="stat-value" name="value" defaultValue={editingStat?.value} placeholder="200+" required /></div>
                  <div className="field"><label htmlFor="stat-label">Label *</label><input id="stat-label" name="label" defaultValue={editingStat?.label} placeholder="Students reached" required /></div>
                  <div className="field"><label htmlFor="stat-order">Display order</label><input id="stat-order" name="order" type="number" min="0" step="1" defaultValue={editingStat?.order ?? homeStats.length} /></div>
                </div>
                <div className="cms-editor-actions"><button className="button button-primary" type="submit">{editingStat ? "Save statistic" : "Add statistic"}</button>{editingStat && <Link className="button button-outline-dark" href="/admin?tab=content">Cancel edit</Link>}</div>
              </form>}
              <div className="admin-table-wrap cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table"><table className="admin-table"><thead><tr><th>Value</th><th>Label</th><th>Order</th>{(hasPermission(access, "gallery.write") || hasPermission(access, "gallery.delete")) && <th>Actions</th>}</tr></thead><tbody>
                {homeStats.map((stat) => <tr key={stat.id}><td>{stat.value}</td><td>{stat.label}</td><td>{stat.order}</td>{(hasPermission(access, "gallery.write") || hasPermission(access, "gallery.delete")) && <td><div className="admin-event-actions">{hasPermission(access, "gallery.write") && <Link href={`/admin?tab=content&editStat=${stat.id}`}>Edit</Link>}{hasPermission(access, "gallery.delete") && <form action={deleteHomeStat}><input type="hidden" name="id" value={stat.id} /><button type="submit">Delete</button></form>}</div></td>}</tr>)}
              </tbody></table></div>
            </section>
            <section className="admin-content-block">
              <div className="admin-section-heading"><div><h3>Gallery media</h3><p>Add photos or videos, and edit the titles and descriptions shown publicly.</p></div><span className="cms-count">{galleryItems.length} items</span></div>
              {hasPermission(access, "gallery.write") && <form action={saveGalleryItem} className="form-card admin-inline-form">
                <h3>{editingGalleryItem ? `Edit gallery item: ${editingGalleryItem.title}` : "Add gallery media"}</h3>
                {editingGalleryItem && <input type="hidden" name="id" value={editingGalleryItem.id} />}
                <div className="form-grid">
                  <div className="field"><label htmlFor="gallery-title">Title *</label><input id="gallery-title" name="title" defaultValue={editingGalleryItem?.title} required /></div>
                  <div className="field"><label htmlFor="gallery-type">Media type</label><select id="gallery-type" name="mediaType" defaultValue={editingGalleryItem?.mediaType ?? "IMAGE"}><option value="IMAGE">Photo</option><option value="VIDEO">Video</option></select></div>
                  <MediaLayoutFields prefix="gallery" initial={editingGalleryItem ? layouts[`GRID_GALLERY_${editingGalleryItem.id}`] : undefined} />
                  <div className="field"><label htmlFor="gallery-order">Display order</label><input id="gallery-order" name="order" type="number" min="0" step="1" defaultValue={editingGalleryItem?.order ?? galleryItems.length} /></div>
                  <div className="field"><label htmlFor="gallery-media-url">Media URL</label><input id="gallery-media-url" name="mediaUrl" type="url" defaultValue={editingGalleryItem?.mediaUrl.startsWith("data:") ? "" : editingGalleryItem?.mediaUrl} placeholder="https://…" /><span className="form-note">For an existing upload, leave blank to keep it. A new upload replaces the URL.</span></div>
                  <div className="field field-full"><label htmlFor="gallery-description">Description</label><textarea id="gallery-description" name="description" defaultValue={editingGalleryItem?.description} /></div>
                  <div className="field field-full"><label htmlFor="gallery-upload">Upload photo or video</label><input id="gallery-upload" name="galleryUpload" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm" /><span className="form-note">JPEG, PNG, GIF, or WebP up to 4 MB; MP4 or WebM up to 6 MB.</span></div>
                </div>
                <div className="cms-editor-actions"><button className="button button-primary" type="submit">{editingGalleryItem ? "Save gallery item" : "Add to gallery"}</button>{editingGalleryItem && <Link className="button button-outline-dark" href="/admin?tab=content">Cancel edit</Link>}</div>
              </form>}
              <div className="admin-table-wrap cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table"><table className="admin-table"><thead><tr><th>Title</th><th>Type</th><th>Description</th><th>Order</th>{(hasPermission(access, "gallery.write") || hasPermission(access, "gallery.delete")) && <th>Actions</th>}</tr></thead><tbody>
                {galleryItems.map((item) => <tr key={item.id}><td>{item.title}</td><td>{item.mediaType}</td><td>{item.description || "—"}</td><td>{item.order}</td>{(hasPermission(access, "gallery.write") || hasPermission(access, "gallery.delete")) && <td><div className="admin-event-actions">{hasPermission(access, "gallery.write") && <Link href={`/admin?tab=content&editGallery=${item.id}`}>Edit</Link>}{hasPermission(access, "gallery.delete") && <form action={deleteGalleryItem}><input type="hidden" name="id" value={item.id} /><button type="submit">Delete</button></form>}</div></td>}</tr>)}
              </tbody></table></div>
            </section>
          </> : <p>Connect MongoDB Atlas to manage homepage statistics and gallery media.</p>}
        </section>}

        {activeTab === "home-media" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Home page content</span><h2>Home Page Media</h2><p>Manage the hero, story videos and copy, involvement image, and home media gallery.</p></div></div>
          {databaseReady ? <>
            {hasPermission(access, "media.write")
              ? <form action={saveHomeStorySection} className="form-card admin-inline-form">
                <h3>Edit the story-video section</h3>
                <div className="form-grid">
                  <div className="field"><label htmlFor="home-story-eyebrow">Section label *</label><input id="home-story-eyebrow" name="eyebrow" defaultValue={homeStorySection.eyebrow} maxLength={80} required /></div>
                  <div className="field"><label htmlFor="home-story-title">Section title *</label><input id="home-story-title" name="title" defaultValue={homeStorySection.title} maxLength={120} required /></div>
                  <div className="field field-full"><label htmlFor="home-story-description">Section description</label><textarea id="home-story-description" name="description" defaultValue={homeStorySection.description} maxLength={500} /></div>
                </div>
                <button className="button button-primary" type="submit">Save section copy</button>
              </form>
              : <div className="form-card"><h3>{homeStorySection.eyebrow}: {homeStorySection.title}</h3><p>{homeStorySection.description}</p></div>}
            <AdminMediaManager layouts={layouts} category="HOME" items={pageMedia.filter((item) => item.category === "HOME")} editingId={editingMedia?.id} canWrite={hasPermission(access, "media.write")} canDelete={hasPermission(access, "media.delete")} />
          </> : <p>Connect MongoDB Atlas to manage home page media.</p>}
        </section>}

        {activeTab === "about-media" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">About page content</span><h2>About Page Media</h2><p>Manage the photo and video grid on the public About page.</p></div></div>
          {databaseReady ? <AdminMediaManager layouts={layouts} category="ABOUT" items={pageMedia.filter((item) => item.category === "ABOUT")} editingId={editingMedia?.id} canWrite={hasPermission(access, "media.write")} canDelete={hasPermission(access, "media.delete")} /> : <p>Connect MongoDB Atlas to manage About page media.</p>}
        </section>}

        {activeTab === "achievements-media" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Achievements page content</span><h2>Achievements Media</h2><p>Manage photos and videos displayed alongside public milestones.</p></div></div>
          {databaseReady ? <AdminMediaManager layouts={layouts} category="ACHIEVEMENTS" items={pageMedia.filter((item) => item.category === "ACHIEVEMENTS")} editingId={editingMedia?.id} canWrite={hasPermission(access, "media.write")} canDelete={hasPermission(access, "media.delete")} /> : <p>Connect MongoDB Atlas to manage achievements media.</p>}
        </section>}

        {activeTab === "timetable" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Team availability</span><h2>Timetable Management</h2><p>Edit the heads and executives assigned to each weekday time slot.</p></div></div>
          {databaseReady ? <TimetableEditor slots={timetable} members={members.map((member) => member.name)} editable={hasPermission(access, "timetable.write")} /> : <p>Connect MongoDB Atlas to manage the timetable.</p>}
        </section>}

        {activeTab === "members" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Public roster</span><h2>Team Roster</h2><p>Manage the Patron, Supervisors, Core Body, Executives, and General Members groups. Empty categories stay hidden publicly.</p></div><span className="cms-count">{members.length} profiles</span></div>
          {databaseReady ? <>
            {hasPermission(access, "team.write") && <><TeamOrder teams={teamNames} /><ReorderList kind="members" items={members.map((member) => ({ id: member.id, label: member.name, detail: canonicalTeam(member.group) }))} /></>}
            {hasPermission(access, "team.write") && <details className="admin-add-member" open={Boolean(editingMember)}>
              <summary className="button button-primary">{editingMember ? `Edit ${editingMember.name}` : "Add New Member"}</summary>
              <form action={saveMember} className="form-card admin-inline-form">
                {editingMember && <input type="hidden" name="id" value={editingMember.id} />}
                <div className="form-grid">
                  <div className="field"><label htmlFor="member-name">Name *</label><input id="member-name" name="name" defaultValue={editingMember?.name} required /></div>
                  <div className="field"><label htmlFor="member-designation">Designation *</label><input id="member-designation" name="designation" defaultValue={editingMember?.designation || editingMember?.role} required /></div>
                  <div className="field"><label htmlFor="member-email">Email address</label><input id="member-email" name="email" type="email" defaultValue={editingMember?.email ?? ""} /></div>
                  <div className="field"><label htmlFor="member-group">Member type</label><select id="member-group" name="group" defaultValue={canonicalTeam(editingMemberGroup)}>{teamNames.map((name) => <option value={name} key={name}>{name}</option>)}</select></div>
                  <div className="field"><label htmlFor="member-roll">Roll number</label><input id="member-roll" name="rollNumber" defaultValue={editingMember?.rollNumber ?? ""} /></div>
                  <div className="field"><label htmlFor="member-program">Department / Program</label><input id="member-program" name="program" defaultValue={editingMember?.program ?? ""} /></div>
                  <MediaLayoutFields prefix="member" initial={editingMember ? layouts[`GRID_MEMBER_${editingMember.id}`] ?? { shape: "portrait", size: 5 } : { shape: "portrait", size: 5 }} />
                  <div className="field field-full"><label htmlFor="member-photo-url">Photo URL</label><input id="member-photo-url" name="photoUrl" type="url" defaultValue={editingMember?.photoUrl.startsWith("data:") ? "" : editingMember?.photoUrl ?? "https://i.pravatar.cc/480?img=1"} /><span className="form-note">Upload a JPEG, PNG, GIF, or WebP portrait (max 2 MB). Leave the URL blank when editing to keep the current photo.</span><input id="member-photo-upload" name="photoUpload" type="file" accept="image/jpeg,image/png,image/gif,image/webp" /></div>
                </div>
                <div className="cms-editor-actions"><button className="button button-primary" type="submit">{editingMember ? "Save changes" : "Add member"}</button>{editingMember && <Link className="button button-outline-dark" href="/admin?tab=members">Cancel edit</Link>}</div>
              </form>
            </details>}
            <form action="/admin" method="get" className="admin-roster-search">
              <input type="hidden" name="tab" value="members" />
              <label htmlFor="member-search">Search team roster</label>
              <input id="member-search" name="query" type="search" defaultValue={typeof query === "string" ? query : ""} placeholder="Search name, designation, department, or roll number" />
              <button className="button button-outline-dark" type="submit">Search</button>
              {memberQuery && <Link className="button button-outline-dark" href="/admin?tab=members">Clear</Link>}
            </form>
            <div className="admin-table-wrap cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table"><table className="admin-table w-full border border-gray-300"><thead className="bg-blue-50"><tr><th className="border border-gray-300 p-3">Photo</th><th className="border border-gray-300 p-3">Name</th><th className="border border-gray-300 p-3">Email</th><th className="border border-gray-300 p-3">Member Type</th><th className="border border-gray-300 p-3">Designation</th><th className="border border-gray-300 p-3">Department / Program</th><th className="border border-gray-300 p-3">Roll Number</th>{(hasPermission(access, "team.write") || hasPermission(access, "team.delete")) && <th className="border border-gray-300 p-3">Actions</th>}</tr></thead><tbody>
              {visibleMembers.map((member) => <tr key={member.id}>
                <td className="border border-gray-300 p-3"><MemberPortrait src={publicMediaUrl(member.photoUrl, "member", member.id, { field: "photoUrl", version: member.updatedAt })} name={member.name} /></td><td className="border border-gray-300 p-3">{member.name}</td><td className="border border-gray-300 p-3">{member.email || "—"}</td><td className="border border-gray-300 p-3">{canonicalTeam(member.group)}</td><td className="border border-gray-300 p-3">{member.designation || member.role}</td><td className="border border-gray-300 p-3">{member.program || "—"}</td><td className="border border-gray-300 p-3">{member.rollNumber || "—"}</td>
                {(hasPermission(access, "team.write") || hasPermission(access, "team.delete")) && <td className="border border-gray-300 p-3"><div className="admin-event-actions">{hasPermission(access, "team.write") && <Link href={`/admin?tab=members&editMember=${member.id}`}>Edit</Link>}{hasPermission(access, "team.delete") && <form action={deleteMember}><input type="hidden" name="id" value={member.id} /><button type="submit">Delete</button></form>}</div></td>}
              </tr>)}
              {!visibleMembers.length && <tr><td className="border border-gray-300 p-3 text-center text-gray-500" colSpan={hasPermission(access, "team.write") || hasPermission(access, "team.delete") ? 8 : 7}>No team members match that search.</td></tr>}
            </tbody></table></div>
          </> : <p>Connect MongoDB Atlas to manage the team page.</p>}
        </section>}

        {activeTab === "applications" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Membership requests</span><h2>Applications</h2><p>Review recent Join CES submissions. The latest 200 applications are shown.</p></div><span className="cms-count">{applications.length} applications</span></div>
          {unreadApplications > 0 && <form action={markApplicationsSeen} className="application-notice"><span>{unreadApplications} new {unreadApplications === 1 ? "application" : "applications"} since you last marked them as read.</span><button type="submit" className="button button-outline-dark">Mark all as read</button></form>}
          {databaseReady ? applications.length ? <div className="admin-table-wrap cms-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table"><table className="admin-table"><thead><tr><th>Applicant</th><th>Contact</th><th>Education</th><th>Department / semester</th><th>Motivation</th><th>Received</th></tr></thead><tbody>
            {applications.map((application) => <tr key={application.id}>
              <td>{application.name}{application.studentId && <small className="application-student-id">Student ID: {application.studentId}</small>}</td>
              <td>{application.email}{application.phoneNumber && <small className="application-student-id">{application.phoneNumber}</small>}</td>
              <td>{application.education || "—"}</td>
              <td>{application.department || "—"}{application.semester && <small className="application-student-id">Semester: {application.semester}</small>}</td>
              <td><details><summary>View details</summary><p><strong>Phone:</strong> {application.phoneNumber || "—"}</p><p><strong>Email:</strong> {application.email}</p><p><strong>Department:</strong> {application.department || "—"}</p><p><strong>Semester:</strong> {application.semester || "—"}</p><p><strong>Why do you want to join?</strong> {application.message || "—"}</p></details></td>
              <td>{application.createdAt.toLocaleDateString("en-GB")}</td>
            </tr>)}
          </tbody></table></div> : <p>No membership applications have been received yet.</p> : <p>Connect MongoDB Atlas to review applications.</p>}
        </section>}

        {activeTab === "responsibilities" && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Event follow-through</span><h2>Responsibilities</h2><p>Assign a duty to any roster member or attach a document to a public or internal event.</p></div></div>
          {databaseReady ? <>
            {hasPermission(access, "responsibilities.write") && <form key={`responsibility-${editingResponsibility?.id ?? "new"}`} action={saveEventResponsibility} className="form-card admin-inline-form" encType="multipart/form-data">
              {editingResponsibility && <input type="hidden" name="id" value={editingResponsibility.id} />}
              <div className="form-grid">
                <div className="field"><label htmlFor="responsibility-event">Event</label><SearchableSelect id="responsibility-event" name="eventRef" placeholder="Search events" options={[
                  ...events.map((event) => ({ value: `PUBLIC:${event.id}`, label: `${event.title} · Public` })),
                  ...internalEvents.map((event) => ({ value: `INTERNAL:${event.id}`, label: `${event.title} · Internal` })),
                ]} defaultValue={editingResponsibility ? `${editingResponsibility.eventType}:${editingResponsibility.eventId}` : ""} required /></div>
                <div className="field"><label htmlFor="responsibility-member">Member</label><SearchableSelect id="responsibility-member" name="memberId" placeholder="Search team members" options={members.map((member) => ({
                  value: member.id,
                  label: `${member.name}${member.rollNumber ? ` · ${member.rollNumber}` : ""} · ${member.group}`,
                }))} defaultValue={editingResponsibility?.memberId ?? ""} /></div>
                <div className="field field-full"><label htmlFor="responsibility-duty">Assigned Responsibility</label><input id="responsibility-duty" name="duty" defaultValue={editingResponsibility?.duty} placeholder="Describe the specific duty" /></div>
                {!editingResponsibility && <div className="field field-full"><label htmlFor="responsibility-file">Or upload a document for this event</label><input id="responsibility-file" name="responsibilityFile" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" /><span className="form-note">PDF, Word, or Excel; max 8 MB. Replaces the prior document while preserving manual assignments.</span></div>}
              </div>
              <div className="cms-editor-actions"><button className="button button-primary" type="submit">{editingResponsibility ? "Save changes" : "Save responsibility"}</button>{editingResponsibility && <Link className="button button-outline-dark" href="/admin?tab=responsibilities">Cancel edit</Link>}</div>
            </form>}
            <ResponsibilityEventList events={responsibilityEvents.map((event) => ({ ...event, count: responsibilityRows.filter((row) => row.eventRef === event.ref && !row.hasFile).length }))} />
          </> : <p>Connect the database to manage responsibilities.</p>}
        </section>}

        {(["finance", "sponsors", "graphics"] as const).map((kind) => activeTab === kind && <section className="admin-panel" key={kind}><div className="admin-section-heading"><div><span className="eyebrow">Event records</span><h2>{kind === "finance" ? "Finance" : kind === "sponsors" ? "Sponsorships" : "Graphic posts"}</h2><p>{kind === "finance" ? "Track event expenses, budgets and receipts." : kind === "sponsors" ? "Track contributions and sponsor commitments." : "Keep event artwork, descriptions and supporting files together."}</p></div></div><p className="form-note">Choose a public or internal event. Each event has its own private sheet.</p><div className="responsibility-event-list">{responsibilityEvents.map((event) => { const [type,id] = event.ref.split(":"); return <Link className="responsibility-event-link" key={event.ref} href={`/admin/operations/${kind}/${type.toLowerCase()}/${id}`}><span><strong>{event.title}</strong><small>{event.category} | {event.date}</small></span><span>Open sheet</span></Link>; })}{!responsibilityEvents.length && <p className="admin-notice">No events are available yet.</p>}</div></section>)}

        {activeTab === "admins" && access.isSuperAdmin && <section className="admin-panel">
          <div className="admin-section-heading"><div><span className="eyebrow">Super Admin controls</span><h2>Admin Accounts &amp; Permissions</h2><p>Permission changes take effect on the next request. Passwords are stored securely and cannot be displayed.</p></div></div>
          <details className="order-editor"><summary>Change my Super Admin password</summary><form action={changeSuperAdminPassword} className="form-card"><label className="field"><span>New password (minimum 12 characters)</span><input name="password" type="password" minLength={12} autoComplete="new-password" required /></label><label className="field"><span>Confirm new password</span><input name="confirmation" type="password" minLength={12} autoComplete="new-password" required /></label><button className="button button-primary" type="submit">Change password</button></form></details>
          {databaseReady ? <>
            <form action={saveAdminAccount} className="form-card admin-inline-form admin-account-form" id="admin-account-editor" key={editingAdmin?.id ?? "new"}>
              <div className="admin-accounts-title"><div><span className="admin-accounts-kicker">ACCOUNT SETTINGS</span><h3>{editingAdmin ? `Edit ${editingAdmin.username}` : "Create an admin"}</h3><p>Set account details and choose access for each module below.</p></div>{editingAdmin && <Link className="admin-cancel-link" href="/admin?tab=admins">Cancel edit</Link>}</div>
              {editingAdmin && <input type="hidden" name="id" value={editingAdmin.id} />}
              <div className="form-grid">
                <div className="field"><label htmlFor="admin-username">Username</label><input id="admin-username" name="username" minLength={3} maxLength={40} pattern="[a-zA-Z0-9._ \-]+" defaultValue={editingAdmin?.username} required /></div>
                <div className="field"><label htmlFor="admin-password">Password {editingAdmin ? "(leave blank to keep current)" : "(minimum 12 characters)"}</label><input id="admin-password" name="password" type="password" minLength={editingAdmin ? 0 : 12} autoComplete="new-password" required={!editingAdmin} /></div>
              </div>
              <fieldset className="permission-matrix"><legend>Module permissions</legend><p>Choose what this admin can do in each section. Add / edit and Delete also grant access to read that section.</p>
                <div className="permission-matrix-head" aria-hidden="true"><span>Module</span><div>{permissionActions.map((action) => <span key={action.key}>{action.label}</span>)}</div></div>
                {permissionGroups.map((group) => <div className="permission-matrix-row" key={group.key}><strong>{group.label}</strong><div className="permission-matrix-actions">{permissionActions.map((action) => { const permission = group.permissions.find((item) => item === `${group.key}.${action.key}`); return permission ? <label key={action.key} className="permission-option"><input type="checkbox" name="permissions" value={permission} aria-label={`${group.label}: ${action.label}`} defaultChecked={editingAdmin?.permissions.includes(permission)} /><span>{action.label}</span></label> : <span key={action.key} className="permission-unavailable" aria-label={`${action.label} is not available for ${group.label}`}>-</span>; })}</div></div>)}
              </fieldset>
              <div className="cms-editor-actions"><button className="button button-primary" type="submit">{editingAdmin ? "Save changes" : "Create admin"}</button>{editingAdmin && <Link className="button button-outline-dark" href="/admin?tab=admins">Cancel</Link>}</div>
            </form>
            <div className="admin-account-list-heading"><div><span className="admin-accounts-kicker">PEOPLE & ACCESS</span><h3>Admin accounts</h3><p>Expand an account to review its access by module.</p></div><span className="cms-count">{admins.length} accounts</span></div>
            <div className="admin-account-list">{admins.map((admin) => { const groups = permissionGroups.filter((group) => group.permissions.some((permission) => admin.permissions.includes(permission))); return <article className="admin-account-card" key={admin.id}><div className="admin-account-card-top"><span className="admin-account-avatar" aria-hidden="true">{admin.username.trim().slice(0, 1).toUpperCase()}</span><div className="admin-account-identity"><h4>{admin.username}</h4><span>{admin.role}</span></div><span className="admin-account-count">{groups.length} {groups.length === 1 ? "module" : "modules"}</span></div>
              <details className="admin-account-access"><summary>View module access</summary>{groups.length ? <div className="admin-access-groups">{groups.map((group) => <div className="admin-access-group" key={group.key}><strong>{group.label}</strong><span>{permissionActions.map((action) => { const direct = admin.permissions.includes(`${group.key}.${action.key}`); const implied = action.key === "read" && group.permissions.some((permission) => !permission.endsWith(".read") && admin.permissions.includes(permission)); return direct || implied ? <span className="admin-access-chip" key={action.key}>{action.label}{implied && !direct ? " (included)" : ""}</span> : null; })}</span></div>)}</div> : <p className="admin-account-empty">No module permissions assigned.</p>}</details>
              <div className="admin-account-card-actions"><Link href={`/admin?tab=admins&editAdmin=${admin.id}#admin-account-editor`}>Edit account</Link><DeleteAdminButton id={admin.id} username={admin.username} /></div></article>; })}{!admins.length && <p className="admin-notice">No other admin accounts yet.</p>}</div>
          </> : <p>Connect MongoDB Atlas to manage administrator accounts.</p>}
        </section>}

        {activeTab === "activity" && access.isSuperAdmin && <section className="admin-panel"><div className="admin-section-heading"><div><span className="eyebrow">Super Admin only</span><h2>Activity log</h2><p>Recent successful administrative changes. Times are shown in Pakistan time; the latest 200 records are displayed.</p></div><span className="cms-count">{activityLog.length} entries</span></div><div className="activity-log">{activityLog.map((entry) => <article className="activity-log-entry" key={entry.id}><div><strong>{entry.title}</strong><span>By {entry.eyebrow}</span>{entry.description && <small>{entry.description}</small>}</div><time dateTime={entry.createdAt.toISOString()}>{entry.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}</time></article>)}{!activityLog.length && <p>No activity has been recorded yet. New changes will appear here.</p>}</div></section>}
        {activeTab === "resources" && <ExcelResources events={responsibilityEvents} canCalendar={hasPermission(access, "calendar.read")} kinds={(["responsibilities", "finance", "sponsors"] as const).filter((kind) => hasPermission(access, `${kind}.read`))} />}
      </div>
    </div>
  </div></section>;
}
