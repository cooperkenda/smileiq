import type { OwnershipType, PracticePoint } from './practice-point';

/**
 * The explorer's "Export CSV": the practices as a spreadsheet file. Pure and
 * client-safe; the explorer turns the text into a download.
 */

/** Byte order mark, so Excel reads the file as UTF-8. */
const BOM = '\uFEFF';

/** RFC 4180 line ending. */
const CRLF = '\r\n';

/**
 * A spreadsheet runs a cell that starts with one of these as a formula, so
 * such a cell is prefixed with a single quote to stay plain text.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

const OWNERSHIP_LABELS: Record<OwnershipType, string> = {
  independent: 'Independent',
  group: 'Group',
  dso: 'DSO',
  unknown: 'Unknown',
};

type Cell = string | number | null | undefined;

interface Column {
  header: string;
  value: (point: PracticePoint) => Cell;
}

/** A timestamp's calendar day, `YYYY-MM-DD`, or empty when unreadable. */
function isoDay(value: string | null): string {
  if (!value) return '';

  const time = Date.parse(value);

  return Number.isNaN(time) ? '' : new Date(time).toISOString().slice(0, 10);
}

/** In file order. */
const COLUMNS: Column[] = [
  { header: 'Name', value: (point) => point.name },
  { header: 'Address', value: (point) => point.addressLine1 },
  { header: 'City', value: (point) => point.city },
  { header: 'Province', value: (point) => point.state },
  { header: 'Postal code', value: (point) => point.postalCode },
  { header: 'Phone', value: (point) => point.phone },
  { header: 'Website', value: (point) => point.website },
  {
    header: 'Ownership',
    value: (point) => OWNERSHIP_LABELS[point.ownershipType],
  },
  { header: 'DSO', value: (point) => point.dso?.name },
  { header: 'Dentists', value: (point) => point.dentistCount },
  { header: 'Operatories', value: (point) => point.operatoryCount },
  { header: 'Year opened', value: (point) => point.openedYear },
  { header: 'Rating', value: (point) => point.rating?.rating },
  { header: 'Review count', value: (point) => point.rating?.reviewCount },
  { header: 'Key contact', value: (point) => point.keyContact?.name },
  {
    header: 'Key contact role',
    value: (point) =>
      point.keyContact
        ? (point.keyContact.role ?? (point.keyContact.isOwner ? 'Owner' : null))
        : null,
  },
  { header: 'Last verified', value: (point) => isoDay(point.lastVerifiedAt) },
];

/**
 * One cell as CSV text: empty for no value, guarded against formulas, and
 * quoted when it holds a quote, comma or line break (quotes doubled).
 */
export function toCsvCell(value: Cell): string {
  if (value === null || value === undefined) return '';

  let text = String(value);

  if (FORMULA_START.test(text)) text = `'${text}`;

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The practices as a CSV file's text, header row first, BOM included. */
export function buildPracticesCsv(points: readonly PracticePoint[]): string {
  const rows = [
    COLUMNS.map((column) => toCsvCell(column.header)),
    ...points.map((point) =>
      COLUMNS.map((column) => toCsvCell(column.value(point))),
    ),
  ];

  return BOM + rows.map((row) => row.join(',')).join(CRLF) + CRLF;
}

/** `smileiq-practices-YYYY-MM-DD.csv`, in the user's own calendar day. */
export function practicesCsvFilename(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `smileiq-practices-${year}-${month}-${day}.csv`;
}
