"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { importCalendar, importResponsibilities } from "@/app/admin/import-actions";
import { trimEmptyTrailingColumns } from "@/lib/excel-columns";

type Table = { headers: string[]; rows: string[][] };
export function ExcelImport({ kind, canReplace, eventRef }: { kind: "calendar" | "responsibilities"; canReplace: boolean; eventRef?: string }) {
  const router = useRouter(); const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null); const [sheetName, setSheetName] = useState(""); const [table, setTable] = useState<Table | null>(null); const [mode, setMode] = useState<"add" | "replace">("add"); const [confirm, setConfirm] = useState(false); const [message, setMessage] = useState(""); const [pending, startTransition] = useTransition();
  function readSheet(book: XLSX.WorkBook, name: string) { setTable(null); setMessage(""); setConfirm(false); setSheetName(name); try {
    const sheet = book.Sheets[name]; if (Object.values(sheet).some((value) => value && typeof value === "object" && "f" in value)) throw new Error("Formula cells are not supported. Save a values-only copy before importing.");
    const matrix = trimEmptyTrailingColumns(XLSX.utils.sheet_to_json<(string | number | boolean | Date | null)[]>(sheet, { header: 1, defval: "", raw: true, blankrows: false }));
    if (matrix.length < 2) throw new Error("The first row must contain column headings followed by data rows.");
    const headers = matrix[0].map((value) => String(value ?? "").trim());
    if (matrix.slice(1).some((row) => row.slice(headers.length).some((value) => value !== "" && value != null))) throw new Error("Some data columns have no heading. Add headings before importing.");
    const rows = matrix.slice(1).filter((row) => row.some((value) => value !== "" && value != null)).map((row) => headers.map((header, i) => {
      const value = row[i]; if (value instanceof Date) return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
      if (/^(event\s*)?date$/i.test(header.trim())) {
        if (typeof value === "number") { const date = XLSX.SSF.parse_date_code(value); if (date) return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`; }
        if (typeof value === "string") { const match = /^(\d{1,2})[- /]([a-zA-Z]{3})[- /](\d{4})$/.exec(value.trim()); if (match) { const month = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(match[2].toLowerCase()); if (month >= 0) return `${match[3]}-${String(month + 1).padStart(2, "0")}-${match[1].padStart(2, "0")}`; } }
      }
      return String(value ?? "").trim();
    }));
    if (!rows.length || rows.length > 500 || headers.length > 60) throw new Error("Use 1-500 data rows and no more than 60 columns."); setTable({ headers, rows });
  } catch (error) { setMessage(error instanceof Error ? error.message : "Could not read the worksheet."); } }
  async function readFile(file: File | undefined) { setTable(null); setWorkbook(null); setSheetName(""); setMessage(""); setConfirm(false); if (!file) return; try {
    if (file.size > 5 * 1024 * 1024) throw new Error("Choose an Excel file no larger than 5 MB.");
    const book = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true }); if (!book.SheetNames.length) throw new Error("This workbook has no worksheets."); setWorkbook(book); readSheet(book, book.SheetNames[0]);
  } catch (error) { setMessage(error instanceof Error ? error.message : "Could not read the workbook."); } }
  // A full navigation remounts the calendar editor and discards its pre-import row state.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  function submit() { if (!table || (mode === "replace" && !confirm)) return; setMessage(""); startTransition(async () => { try { const payload = { ...table, mode, eventRef }; const result = kind === "calendar" ? await importCalendar(payload) : await importResponsibilities(payload); if (kind === "calendar" && "count" in result) { window.location.assign(`/admin?tab=calendar&status=imported&count=${result.count}`); return; } setMessage(result.message); setTable(null); setConfirm(false); router.refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : "Import failed. No changes were saved."); } }); }
  return <details className="excel-import"><summary>Import from Excel</summary><div className="excel-import-body"><p>{kind === "calendar" ? "Import internal calendar events. Event Name and Date are required; unrecognised columns become custom calendar columns." : "Import assignments for this event. Name and Responsibility are required; other columns are retained as extra fields."} Choose the worksheet with headings in the first row. Dates must be Excel dates, YYYY-MM-DD, or DD-MMM-YYYY.</p><label className="field"><span>Excel workbook (.xlsx or .xls)</span><input type="file" accept=".xlsx,.xls" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void readFile(file); }} /></label>
    {workbook && <label className="field"><span>Worksheet</span><select value={sheetName} onChange={(event) => readSheet(workbook, event.target.value)}>{workbook.SheetNames.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>}
    {table && <><div className="excel-import-options"><label><input type="radio" name={`import-mode-${kind}`} checked={mode === "add"} onChange={() => { setMode("add"); setConfirm(false); }} /> Add rows and keep existing data</label>{canReplace && <label><input type="radio" name={`import-mode-${kind}`} checked={mode === "replace"} onChange={() => setMode("replace")} /> Replace existing {kind === "calendar" ? "calendar events" : "assignments for this event"}</label>}</div>{mode === "replace" && <label className="excel-replace-warning"><input type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} /> I understand that existing {kind === "calendar" ? "internal calendar events and their attachments" : "manual assignments for this event"} will be removed. {kind === "responsibilities" ? "Attached documents are kept." : "Replace is blocked when events have responsibility records."}</label>}
    <p><strong>Preview only - nothing has been saved yet.</strong> Review the data and choose the import button below.</p><p><strong>Preview:</strong> {table.rows.length} rows and {table.headers.length} columns. Review headings and values before importing. The first 5 rows are shown.</p><div className="cms-table-scroll" tabIndex={0} role="region" aria-label="Excel import preview"><table className="admin-table"><thead><tr>{table.headers.map((header, i) => <th key={i}>{header || "(missing heading)"}</th>)}</tr></thead><tbody>{table.rows.slice(0,5).map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{value}</td>)}</tr>)}</tbody></table></div><button type="button" className="button button-primary" disabled={pending || (mode === "replace" && !confirm)} onClick={submit}>{pending ? "Importing..." : mode === "add" ? "Add imported rows" : "Replace with imported rows"}</button></>}
    {message && <p className="cms-feedback" role="status">{message}</p>}</div></details>;
}
