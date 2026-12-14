import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { defaultSheet, operationsKey, operationTitles, validKind, type OperationsSheet } from "@/lib/operations";
import { OperationsEditor } from "@/components/operations-editor";
export const dynamic="force-dynamic";
export default async function OperationsPage({params}:{params:Promise<{kind:string;type:string;id:string}>}){
  const access=await getAdminAccess();if(!access)redirect("/login");const {kind,type,id}=await params;if(!validKind(kind)||!["public","internal"].includes(type)||!/^[a-f\d]{24}$/i.test(id))notFound();if(!hasPermission(access,`${kind}.read`))redirect("/admin");
  const event=type==="public"?await prisma.event.findUnique({where:{id},select:{title:true,date:true,category:true}}):await prisma.internalEvent.findUnique({where:{id},select:{title:true,date:true,category:true}});if(!event)notFound();
  const record=await prisma.mediaSection.findUnique({where:{key:operationsKey(kind,type,id)}});let sheet:OperationsSheet;try{sheet=record?JSON.parse(record.description):defaultSheet(kind);}catch{throw new Error("The saved sheet could not be read.");}
  return <section className="admin-page"><div className="container"><div className="admin-edit-heading"><Link className="admin-back-link" href={`/admin?tab=${kind}`}>Back to {operationTitles[kind]}</Link><span className="eyebrow">{type.toUpperCase()} EVENT / {operationTitles[kind].toUpperCase()}</span><h1>{event.title}</h1><p>{event.category} | {event.date.toLocaleDateString("en-GB",{timeZone:"UTC"})}</p></div><OperationsEditor key={`${kind}-${type}-${id}`} kind={kind} type={type} eventId={id} sheet={sheet} revision={record?.updatedAt.toISOString() ?? null} canWrite={hasPermission(access,`${kind}.write`)} canDelete={hasPermission(access,`${kind}.delete`)} /></div></section>;
}
