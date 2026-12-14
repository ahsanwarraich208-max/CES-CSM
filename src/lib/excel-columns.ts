export type ExcelCell = string | number | boolean | Date | null | undefined;

function empty(value: ExcelCell): boolean {
  return value == null || (typeof value === "string" && value.trim() === "");
}

/** Ignore spreadsheet formatting beyond the last populated column, but never discard data. */
export function trimEmptyTrailingColumns(matrix: ExcelCell[][]): ExcelCell[][] {
  let lastPopulated = -1;
  for (const row of matrix) {
    for (let index = row.length - 1; index > lastPopulated; index--) {
      if (!empty(row[index])) { lastPopulated = index; break; }
    }
  }
  return matrix.map((row) => row.slice(0, lastPopulated + 1));
}
