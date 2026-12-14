import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { trimEmptyTrailingColumns } from '../src/lib/excel-columns.ts';

const sheet = XLSX.utils.aoa_to_sheet([
  ['Event Name', 'Event Date', 'Day', 'Venue', 'Time', 'Total Budget', 'Total Expenses', 'Participant Count', 'Male Participants (Names)', 'Female Participants (Names)', 'Remarks'],
  ['Example event', '2026-11-21', 'Saturday', 'Campus', '11:00', '', '', 13, 'One', 'Two', ''],
]);
sheet['!ref'] = 'A1:AX2';
const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true, blankrows: false });
const trimmed = trimEmptyTrailingColumns(matrix);
assert.equal(trimmed[0].length, 11);
assert.equal(trimmed[1][7], 13);
assert.equal(trimmed[1][8], 'One');

const missingHeading = trimEmptyTrailingColumns([['Name', ''], ['Example', 'important data']]);
assert.equal(missingHeading[0].length, 2);
assert.equal(missingHeading[0][1], '');
assert.equal(missingHeading[1][1], 'important data');
assert.equal(trimEmptyTrailingColumns([['Name', 'Count', '', ''], ['Event', 0, '', '']])[0].length, 2);
console.log('Excel trailing-column checks passed.');
