import { NextResponse } from "next/server";
import { getAdminAccess, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { privateFileResponse } from "@/lib/private-file-response";

const allowedTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess();
  if (!access) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const type = new URL(request.url).searchParams.get("type");
  let document: { fileData: string | null; fileType: string | null; fileName: string | null } | null = null;

  if (type === "budget" || type === "expenses") {
    if (!hasPermission(access, "calendar.read")) return NextResponse.json({ error: "Permission denied." }, { status: 403 });
    const event = await prisma.internalEvent.findUnique({
      where: { id },
      select: {
        budgetFileData: true, budgetFileType: true, budgetFileName: true,
        expensesFileData: true, expensesFileType: true, expensesFileName: true,
      },
    });
    if (event) {
      document = type === "budget"
        ? { fileData: event.budgetFileData, fileType: event.budgetFileType, fileName: event.budgetFileName }
        : { fileData: event.expensesFileData, fileType: event.expensesFileType, fileName: event.expensesFileName };
    }
  } else if (type === "responsibility") {
    if (!hasPermission(access, "responsibilities.read")) return NextResponse.json({ error: "Permission denied." }, { status: 403 });
    document = await prisma.eventResponsibility.findUnique({
      where: { id },
      select: { fileData: true, fileType: true, fileName: true },
    });
  } else {
    return NextResponse.json({ error: "Invalid document type." }, { status: 400 });
  }

  if (!document?.fileData || !document.fileName || !document.fileType) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  const match = /^data:([^;]+);base64,([a-z0-9+/]+=*)$/i.exec(document.fileData);
  if (!match || match[1] !== document.fileType || !allowedTypes.has(match[1])) {
    return NextResponse.json({ error: "Stored document is invalid." }, { status: 500 });
  }
  const safeName = document.fileName.replace(/[\r\n"]/g, "_");
  return privateFileResponse(request, Buffer.from(match[2], "base64"), {
      "Content-Type": match[1],
      "Content-Disposition": `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
  });
}
