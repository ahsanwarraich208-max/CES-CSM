"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { recordAdminActivity } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/permissions";
import { defaultSheet, operationsKey, validKind, type OperationsKind, type OperationsSheet } from "@/lib/operations";
import { resolveStagedFile } from "@/lib/staged-upload";

function validateReference(kind: string, type: string, id: string): asserts kind is OperationsKind { if (!validKind(kind) || !["public","internal"].includes(type) || !/^[a-f\d]{24}$/i.test(id)) throw new Error("Invalid event or section."); }
function parseSheet(value: string | undefined, kind: OperationsKind): OperationsSheet { if (!value) return defaultSheet(kind); try { return JSON.parse(value) as OperationsSheet; } catch { throw new Error("Stored sheet is invalid. Contact the administrator."); } }
async function eventExists(type: string,id: string) { const event = type === "public" ? await prisma.event.findUnique({where:{id},select:{id:true}}) : await prisma.internalEvent.findUnique({where:{id},select:{id:true}}); if (!event) throw new Error("The selected event no longer exists."); }
function validateSheet(raw: OperationsSheet): OperationsSheet {
  if (!raw || !Array.isArray(raw.columns) || !Array.isArray(raw.rows) || raw.columns.length < 1 || raw.columns.length > 40 || raw.rows.length > 500 || typeof raw.budget !== "string" || raw.budget.length > 30) throw new Error("The sheet must have 1-40 columns and at most 500 rows.");
  if (raw.budget && (!Number.isFinite(Number(raw.budget)) || Number(raw.budget) < 0)) throw new Error("Budget must be a non-negative number.");
  const ids = new Set<string>(), labels = new Set<string>();
  for (const column of raw.columns) { if (!column || !/^[a-zA-Z0-9_-]{1,60}$/.test(column.id) || typeof column.label !== "string" || !column.label.trim() || column.label.length > 80 || !["text","amount"].includes(column.type) || ids.has(column.id) || labels.has(column.label.trim().toLowerCase())) throw new Error("Column names and IDs must be valid and unique."); ids.add(column.id); labels.add(column.label.trim().toLowerCase()); }
  const rowIds=new Set<string>();
  for (const row of raw.rows) { if (!row || !/^[a-zA-Z0-9_-]{1,60}$/.test(row.id) || rowIds.has(row.id) || !row.values || typeof row.values !== "object" || Array.isArray(row.values)) throw new Error("Invalid row."); rowIds.add(row.id); for (const [key,val] of Object.entries(row.values)) { if (!ids.has(key) || typeof val !== "string" || val.length > 5000) throw new Error("A cell is invalid or too long."); const col=raw.columns.find((item)=>item.id===key); if (col?.type === "amount" && val.trim() && (!Number.isFinite(Number(val.replace(/,/g,""))) || Number(val.replace(/,/g,"")) < 0)) throw new Error(`Enter a non-negative amount in ${col.label}.`); } if(row.attachment && (!/^[a-f\d]{32}$/.test(row.attachment.id) || typeof row.attachment.name !== "string" || row.attachment.name.length > 255)) throw new Error("Invalid attachment."); }
  if(JSON.stringify(raw).length > 1000000) throw new Error("The sheet is too large to save."); return raw;
}
export async function saveOperationsSheet(kind: string,type: string,id: string,raw: OperationsSheet,revision: string | null) {
  validateReference(kind,type,id); const access=await requirePermission(`${kind}.write`); await eventExists(type,id); const sheet=validateSheet(raw); const key=operationsKey(kind,type,id);
  const revisionSaved = await prisma.$transaction(async tx=>{ const current=await tx.mediaSection.findUnique({where:{key}}); if((current?.updatedAt.toISOString() ?? null)!==revision) throw new Error("This sheet changed in another session. Reload before saving to avoid overwriting changes."); const previous=parseSheet(current?.description,kind); const removedRows=previous.rows.filter(row=>!sheet.rows.some(item=>item.id===row.id)); const removedColumns=previous.columns.filter(col=>!sheet.columns.some(item=>item.id===col.id)); if((removedRows.length || removedColumns.length) && !hasPermission(access,`${kind}.delete`)) throw new Error("Delete permission is required to remove rows or columns."); for(const row of sheet.rows){const old=previous.rows.find(item=>item.id===row.id);if(JSON.stringify(row.attachment ?? null)!==JSON.stringify(old?.attachment ?? null))throw new Error("Attachments can only be changed using the upload control.");} for(const row of removedRows){if(row.attachment)await tx.mediaSection.deleteMany({where:{key:`OPS_FILE_${row.attachment.id}`}});} const saved = await tx.mediaSection.upsert({where:{key},create:{key,title:`${kind} sheet`,description:JSON.stringify(sheet)},update:{description:JSON.stringify(sheet)}}); return saved.updatedAt.toISOString(); });
  await recordAdminActivity(`Save ${kind} sheet`, `${type}:${id}`);
  revalidatePath(`/admin/operations/${kind}/${type}/${id}`); return {message:"Sheet saved.", revision:revisionSaved};
}
export async function uploadOperationsFile(formData: FormData) {
  const kind=String(formData.get("kind")??""),type=String(formData.get("type")??""),id=String(formData.get("eventId")??""),rowId=String(formData.get("rowId")??""); validateReference(kind,type,id);await requirePermission(`${kind}.write`);await eventExists(type,id);
  const fileEntry=formData.get("file"),file=fileEntry instanceof File?await resolveStagedFile(fileEntry):fileEntry;if(!(file instanceof File)||!file.size||file.size>5*1024*1024)throw new Error("Choose a file no larger than 5 MB.");
  if(file.name.length>255)throw new Error("File name is too long.");
  const expectedRevision=String(formData.get("revision")??""); if(!expectedRevision)throw new Error("Save or reload the sheet before uploading.");
  const key=operationsKey(kind,type,id), fileId=randomUUID().replace(/-/g,"");const data=Buffer.from(await file.arrayBuffer()).toString("base64");
  const revisionSaved = await prisma.$transaction(async tx=>{const current=await tx.mediaSection.findUnique({where:{key}});if(!current)throw new Error("Save the sheet before uploading a file.");if(current.updatedAt.toISOString()!==expectedRevision)throw new Error("This sheet changed in another session. Reload before uploading.");const sheet=parseSheet(current.description,kind);const row=sheet.rows.find(item=>item.id===rowId);if(!row)throw new Error("Save the row before uploading a file.");const old=row.attachment;row.attachment={id:fileId,name:file.name};await tx.mediaSection.create({data:{key:`OPS_FILE_${fileId}`,title:file.name,description:JSON.stringify({kind,type,eventId:id,mime:"application/octet-stream",data})}});const saved=await tx.mediaSection.update({where:{key},data:{description:JSON.stringify(sheet)}});if(old)await tx.mediaSection.deleteMany({where:{key:`OPS_FILE_${old.id}`}});return saved.updatedAt.toISOString();});
  await recordAdminActivity(`Upload ${kind} file`, `${type}:${id} | ${file.name}`);
  revalidatePath(`/admin/operations/${kind}/${type}/${id}`); return { revision: revisionSaved, attachment: { id:fileId, name:file.name } };
}
