"use server";
import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/permissions";

export async function deleteCalendarSelection(eventIds: string[], columnIds: string[], expectedColumnIds: string[]) {
  if (!Array.isArray(eventIds) || !Array.isArray(columnIds) || !Array.isArray(expectedColumnIds) || eventIds.length + columnIds.length === 0 || eventIds.length > 500 || columnIds.length > 100 || expectedColumnIds.length > 100 || [...eventIds, ...columnIds, ...expectedColumnIds].some((id) => typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) || new Set(eventIds).size !== eventIds.length || new Set(columnIds).size !== columnIds.length) throw new Error("Invalid selection.");
  const access = await requirePermission(eventIds.length ? "calendar.delete" : "calendar.write");
  if (columnIds.length && !hasPermission(access, "calendar.write")) throw new Error("Calendar edit permission is required to delete columns.");
  await prisma.$transaction(async (tx) => {
    const columns = await tx.eventCalendarColumn.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true } });
    if (columns.map((column) => column.id).join(",") !== expectedColumnIds.join(",")) throw new Error("Calendar columns changed. Refresh before deleting.");
    if (columnIds.some((id) => !columns.some((column) => column.id === id))) throw new Error("A selected column no longer exists.");
    const selectedEvents = await tx.internalEvent.findMany({ where: { id: { in: eventIds } }, select: { id: true } });
    if (selectedEvents.length !== eventIds.length) throw new Error("A selected event no longer exists. Refresh before deleting.");
    if (eventIds.length) {
      const linked = await tx.eventResponsibility.count({ where: { eventType: "INTERNAL", eventId: { in: eventIds } } });
      if (linked && !hasPermission(access, "responsibilities.delete")) throw new Error("Selected events have responsibilities. Responsibility delete permission is required to remove them.");
      if (linked) await tx.eventResponsibility.deleteMany({ where: { eventType: "INTERNAL", eventId: { in: eventIds } } });
      await tx.mediaSection.deleteMany({ where: { key: { in: eventIds.map((id) => `CALENDAR_REFERENCE_${id}`) } } });
      await tx.internalEvent.deleteMany({ where: { id: { in: eventIds } } });
    }
    if (columnIds.length) {
      const keepIndexes = columns.map((column, index) => columnIds.includes(column.id) ? -1 : index).filter((index) => index >= 0);
      const events = await tx.internalEvent.findMany({ select: { id: true, customValues: true } });
      for (const event of events) await tx.internalEvent.update({ where: { id: event.id }, data: { customValues: keepIndexes.map((index) => event.customValues[index] ?? "") } });
      await tx.eventCalendarColumn.deleteMany({ where: { id: { in: columnIds } } });
      const remaining = columns.filter((column) => !columnIds.includes(column.id));
      for (const [order, column] of remaining.entries()) await tx.eventCalendarColumn.update({ where: { id: column.id }, data: { order } });
    }
  }, { timeout: 60000 });
  await recordAdminActivity("Delete calendar selection", `${eventIds.length} events, ${columnIds.length} columns`);
  revalidatePath("/admin");
  return { message: `Deleted ${eventIds.length} event(s) and ${columnIds.length} custom column(s).` };
}

export async function setCalendarExecuted(id: string, executed: boolean) {
  await requirePermission("calendar.write");
  if (!/^[a-f\d]{24}$/i.test(id) || typeof executed !== "boolean") throw new Error("Invalid event or status.");
  const result = await prisma.internalEvent.updateMany({ where: { id }, data: { executed } });
  if (!result.count) throw new Error("Event not found. Refresh the calendar.");
  await recordAdminActivity("Update event execution status", id);
  revalidatePath("/admin");
}
