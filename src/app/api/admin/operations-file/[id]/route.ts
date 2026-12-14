import { NextResponse } from "next/server";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { operationsKey, validKind, type OperationsSheet } from "@/lib/operations";
import { privateFileResponse } from "@/lib/private-file-response";

export async function GET(request: Request, { params }: { params: Promise<{ id:string }> }) {
  const access=await getAdminAccess();if(!access)return NextResponse.json({error:"Authentication required."},{status:401});const {id}=await params;if(!/^[a-f\d]{32}$/.test(id))return NextResponse.json({error:"Not found."},{status:404});
  const file=await prisma.mediaSection.findUnique({where:{key:`OPS_FILE_${id}`}});if(!file)return NextResponse.json({error:"Not found."},{status:404});
  let content:{kind:string;type:string;eventId:string;mime:string;data:string};try{content=JSON.parse(file.description);}catch{return NextResponse.json({error:"Invalid file."},{status:500});}
  if(!validKind(content.kind)||!["public","internal"].includes(content.type)||!/^[a-f\d]{24}$/i.test(content.eventId)||!hasPermission(access,`${content.kind}.read`))return NextResponse.json({error:"Permission denied."},{status:403});
  const sheet=await prisma.mediaSection.findUnique({where:{key:operationsKey(content.kind,content.type,content.eventId)},select:{description:true}});let linked=false;try{const parsed=JSON.parse(sheet?.description ?? "{}") as OperationsSheet;linked=Array.isArray(parsed.rows)&&parsed.rows.some(row=>row.attachment?.id===id);}catch{}if(!linked)return NextResponse.json({error:"Not found."},{status:404});
  if(!/^(image\/(jpeg|png|webp|gif)|application\/(octet-stream|pdf|msword|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|vnd\.ms-excel))$/i.test(content.mime)||!/^[a-z0-9+/]+=*$/i.test(content.data))return NextResponse.json({error:"Invalid file."},{status:500});
  return privateFileResponse(request, Buffer.from(content.data,"base64"), {"Content-Type":content.mime,"Content-Disposition":`attachment; filename*=UTF-8''${encodeURIComponent(file.title)}`});
}
