import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { defaultSheet, operationsKey, type OperationsSheet } from "@/lib/operations";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await getAdminAccess();
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  if (kind !== "calendar" && kind !== "responsibilities" && kind !== "finance" && kind !== "sponsors") return NextResponse.json({ error: "Invalid export." }, { status: 400 });
  if (!hasPermission(access, `${kind}.read`)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const workbook = XLSX.utils.book_new();
  if (kind === "calendar") {
    const [events, columns, references] = await Promise.all([
      prisma.internalEvent.findMany({ orderBy: { date: "desc" }, select: { id:true,title:true,date:true,venue:true,time:true,category:true,participantCount:true,maleParticipants:true,femaleParticipants:true,budget:true,expenses:true,shortDescription:true,detailedDescription:true,guests:true,executed:true,comingSoon:true,customValues:true,budgetFileName:true,expensesFileName:true } }),
      prisma.eventCalendarColumn.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] }),
      prisma.mediaSection.findMany({ where: { key: { startsWith: "CALENDAR_REFERENCE_" } }, select: { key:true,title:true } }),
    ]);
    const refs = new Map(references.map((file) => [file.key,file.title]));
    const headers = ["Event Name","Event Date","Venue","Time","Category","Participant Count","Male Participants","Female Participants","Budget","Expenses","Short Description","Detailed Description","Guests","Executed","Coming Soon","Budget file","Expenses file","Reference material",...columns.map((column) => column.title)];
    const rows = events.map((event) => [event.title,event.date.toISOString().slice(0,10),event.venue,event.time,event.category,event.participantCount,event.maleParticipants.join("; "),event.femaleParticipants.join("; "),event.budget ?? "",event.expenses ?? "",event.shortDescription,event.detailedDescription,event.guests.join("; "),event.executed ? "Yes" : "No",event.comingSoon ? "Yes" : "No",event.budgetFileName ?? "",event.expensesFileName ?? "",refs.get(`CALENDAR_REFERENCE_${event.id}`) ?? "",...columns.map((_,index) => event.customValues[index] ?? "")]);
    XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([headers,...rows]),"Event Calendar");
  } else {
    const refs = url.searchParams.getAll("event").map((ref) => ref.toLowerCase());
    if (!refs.length || refs.length > 100 || new Set(refs).size !== refs.length || refs.some((ref) => !/^(public|internal):[a-f\d]{24}$/.test(ref))) return NextResponse.json({ error:"Select 1 to 100 different events." },{ status:400 });
    const eventIndex: (string | number)[][] = [["Number", "Event", "Date", "Event type", "Records sheet"]];
    for (const [index,ref] of refs.entries()) {
    const [type,id] = ref.split(":");
    const number = index + 1;
    const event = type === "public" ? await prisma.event.findUnique({where:{id},select:{title:true,date:true}}) : await prisma.internalEvent.findUnique({where:{id},select:{title:true,date:true}});
    if (!event) return NextResponse.json({ error:"An event was not found. Refresh the list and try again." },{ status:404 });
    eventIndex.push([number,event.title,event.date.toISOString().slice(0,10),type,`Event ${number}`]);
    if (kind === "responsibilities") {
      const [assignments,legacy] = await Promise.all([
        prisma.eventResponsibility.findMany({where:{eventType:type.toUpperCase(),eventId:id,hasFile:false},orderBy:{createdAt:"asc"}}),
        type === "public" ? prisma.responsibility.findMany({where:{eventId:id},orderBy:{createdAt:"asc"}}) : Promise.resolve([]),
      ]);
      const extras = (value: unknown): Record<string,string> => { if (Array.isArray(value)) return Object.fromEntries(value.filter((item) => item && typeof item.title === "string" && typeof item.value === "string").map((item) => [item.title,item.value])); if (!value || typeof value !== "object") return {}; return Object.fromEntries(Object.entries(value).filter(([,v]) => typeof v === "string")) as Record<string,string>; };
      const columns = [...new Set(assignments.flatMap((row) => Object.keys(extras(row.extraFields))))];
      const rows = assignments.map((row) => [row.memberName,row.rollNumber,row.designation ?? "",row.department ?? "",row.duty,...columns.map((column) => extras(row.extraFields)[column] ?? "")]);
      XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([["Name","Roll number","Designation","Department","Responsibility",...columns],...rows,...legacy.map((row) => [row.memberName,"","","",row.roleDuty,...columns.map(() => "")])]),`Event ${number}`);
      const docs = await prisma.eventResponsibility.findMany({where:{eventType:type.toUpperCase(),eventId:id,hasFile:true},select:{fileName:true}});
      if (docs.length) XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([["Attachment name"],...docs.map((doc) => [doc.fileName ?? ""])]),`Files ${number}`);
    } else {
      const record = await prisma.mediaSection.findUnique({where:{key:operationsKey(kind,type,id)},select:{description:true}});
      let sheet: OperationsSheet = defaultSheet(kind);
      if (record?.description) { try { sheet=JSON.parse(record.description) as OperationsSheet; } catch { return NextResponse.json({error:"The saved sheet could not be read."},{status:500}); } }
      XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([sheet.columns.map((column) => column.label),...sheet.rows.map((row) => sheet.columns.map((column) => row.values[column.id] ?? ""))]),`Event ${number}`);
      if (kind === "finance") { const total=sheet.columns.filter((column) => column.type === "amount").reduce((sum,column) => sum+sheet.rows.reduce((amount,row) => amount+(Number((row.values[column.id] ?? "").replace(/,/g,"")) || 0),0),0); XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([["Budget",sheet.budget],["Total expenses",total]]),`Summary ${number}`); }
      const attachments=sheet.rows.filter((row) => row.attachment).map((row) => [row.values.name ?? row.id,row.attachment?.name ?? ""]);
      if (attachments.length) XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([["Record","Attachment name"],...attachments ]),`Files ${number}`);
    }
    }
    XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet(eventIndex),"Event index");
  }
  const data = XLSX.write(workbook,{type:"buffer",bookType:"xlsx"}) as Buffer;
  return new Response(new Uint8Array(data),{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":`attachment; filename="ces-${kind}.xlsx"`,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}

