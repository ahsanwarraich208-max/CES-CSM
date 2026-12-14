export type OperationsKind = "finance" | "sponsors" | "graphics";
export type SheetColumn = { id: string; label: string; type: "text" | "amount" };
export type SheetRow = { id: string; values: Record<string,string>; attachment?: { id: string; name: string } };
export type OperationsSheet = { columns: SheetColumn[]; rows: SheetRow[]; budget: string };
export const operationTitles: Record<OperationsKind, string> = { finance: "Finance", sponsors: "Sponsorships", graphics: "Graphic posts" };
export function defaultSheet(kind: OperationsKind): OperationsSheet {
  const columns: SheetColumn[] = kind === "finance" ? [{id:"name",label:"Expense name",type:"text"},{id:"category",label:"Category",type:"text"},{id:"description",label:"Description",type:"text"},{id:"amount",label:"Amount",type:"amount"},{id:"notes",label:"Notes",type:"text"}] : kind === "sponsors" ? [{id:"name",label:"Sponsor name",type:"text"},{id:"category",label:"Sponsor type",type:"text"},{id:"description",label:"Description",type:"text"},{id:"amount",label:"Amount contributed",type:"amount"},{id:"commitment",label:"What we provide",type:"text"},{id:"notes",label:"Notes",type:"text"}] : [{id:"name",label:"Post title",type:"text"},{id:"description",label:"Description",type:"text"},{id:"notes",label:"Notes",type:"text"}];
  return {columns,rows:[],budget:""};
}
export function operationsKey(kind: OperationsKind, type: string, id: string) { return `OPS_SHEET_${kind}_${type}_${id}`; }
export function validKind(value: string): value is OperationsKind { return ["finance","sponsors","graphics"].includes(value); }
