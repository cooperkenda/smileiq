/**
 * A lead list as a CSV file. Pure text building, no React and no server
 * imports, so it unit tests without a database.
 *
 * The file is written for spreadsheets: it opens on a UTF-8 byte order mark
 * (Excel reads accents wrong without one), ends every row with CRLF
 * (RFC 4180), and no cell can run as a formula.
 */

/** The UTF-8 byte order mark as a string: it encodes to EF BB BF. */
export const CSV_BYTE_ORDER_MARK = '\uFEFF';

const CSV_ROW_END = '\r\n';

/** A text cell that opens on one of these runs as a formula in a spreadsheet. */
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * A cell holding one of these must be quoted. RFC 4180 names the comma, the
 * double quote and the line breaks; a tab is quoted too, because a reader
 * that guesses the delimiter can take it for one and split the cell.
 */
const NEEDS_QUOTES = /[",\t\r\n]/;

export type CsvValue = string | number | null | undefined;

/**
 * One cell. A text value that starts with `=`, `+`, `-`, `@`, a tab or a
 * carriage return gets a leading single quote, so a spreadsheet shows it as
 * text and never runs it (CSV or formula injection). Numbers are written as
 * they are. A value with a comma, a double quote, a tab or a line break is
 * wrapped in double quotes with its own quotes doubled, and so is one with
 * spaces at either end, which some readers trim otherwise.
 */
export function csvCell(value: CsvValue): string {
  if (value == null) return '';

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  const text = FORMULA_START.test(value) ? `'${value}` : value;

  if (NEEDS_QUOTES.test(text) || text !== text.trim()) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}

/** A header row and data rows as CSV text, byte order mark first. */
export function buildCsv(
  header: readonly string[],
  rows: readonly (readonly CsvValue[])[],
): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(','));

  return CSV_BYTE_ORDER_MARK + lines.join(CSV_ROW_END) + CSV_ROW_END;
}

/** One practice in a list, as the export reads it. */
export interface ListCsvRow {
  name: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  /** The two letter province code, as stored. */
  province: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  /** The ownership type's label (`Independent`), never the stored value. */
  ownership: string;
  dso: string | null;
  dentists: number | null;
  operatories: number | null;
  yearOpened: number | null;
  /** When the practice was saved to the list (an ISO timestamp). */
  addedAt: string;
  note: string | null;
}

/** The export's columns, in file order. */
export const LIST_CSV_COLUMNS = [
  'name',
  'address',
  'city',
  'province',
  'postalCode',
  'phone',
  'email',
  'website',
  'ownership',
  'dso',
  'dentists',
  'operatories',
  'yearOpened',
  'dateAdded',
  'note',
] as const;

export type ListCsvColumn = (typeof LIST_CSV_COLUMNS)[number];

/** The day of an ISO timestamp, `2026-12-10` (UTC), or empty when unreadable. */
export function csvDate(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function listCsvCells(row: ListCsvRow): Record<ListCsvColumn, CsvValue> {
  return {
    name: row.name,
    address: [row.addressLine1, row.addressLine2]
      .map((line) => line?.trim())
      .filter(Boolean)
      .join(', '),
    city: row.city,
    province: row.province,
    postalCode: row.postalCode,
    phone: row.phone,
    email: row.email,
    website: row.website,
    ownership: row.ownership,
    dso: row.dso,
    dentists: row.dentists,
    operatories: row.operatories,
    yearOpened: row.yearOpened,
    dateAdded: csvDate(row.addedAt),
    note: row.note,
  };
}

/**
 * The whole file for a list: the header row (the caller's labels, one per
 * column) then one row per practice. A list with no practices is the header
 * row alone.
 */
export function buildListCsv(
  rows: readonly ListCsvRow[],
  labels: Record<ListCsvColumn, string>,
): string {
  return buildCsv(
    LIST_CSV_COLUMNS.map((column) => labels[column]),
    rows.map((row) => {
      const cells = listCsvCells(row);

      return LIST_CSV_COLUMNS.map((column) => cells[column]);
    }),
  );
}

const FILENAME_MAX_LENGTH = 60;

/**
 * A download file name from a list's name: accents folded, lower case, runs
 * of anything but letters and digits as one hyphen, at most 60 characters
 * before `.csv`. A name with nothing usable in it becomes `list.csv`.
 */
export function listCsvFilename(listName: string): string {
  const slug = listName
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, FILENAME_MAX_LENGTH)
    .replace(/^-+|-+$/g, '');

  return `${slug || 'list'}.csv`;
}

/**
 * The `Content-Disposition` value for the download. The file name is plain
 * ASCII by construction (`listCsvFilename`), so it needs no escaping and no
 * `filename*` form.
 */
export function listCsvContentDisposition(listName: string): string {
  return `attachment; filename="${listCsvFilename(listName)}"`;
}
