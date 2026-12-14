import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AdminEventForm } from "@/components/admin-event-form";
import { isDatabaseConfigured } from "@/lib/database-mode";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { getEvents } from "@/lib/events";

export const metadata = { title: "Edit event" };
export const dynamic = "force-dynamic";

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]/edit">) {
  const access = await getAdminAccess();
  if (!access) redirect("/login");
  if (!hasPermission(access, "events.write")) redirect("/admin");
  if (!isDatabaseConfigured()) redirect("/admin");
  const { id } = await params;
  const event = (await getEvents()).find((item) => item.id === id);
  if (!event) notFound();

  return <section className="admin-page"><div className="container" style={{ maxWidth: 850 }}>
    <div className="admin-edit-heading"><Link className="admin-back-link" href="/admin?tab=events">Back to events</Link><span className="eyebrow">PUBLIC WEBSITE / EVENTS</span><h1>Edit event</h1><p>Update the details shown on the public website.</p></div>
    <AdminEventForm event={event} />
  </div></section>;
}
