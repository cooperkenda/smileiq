import { describe, expect, it } from 'vitest';

import {
  CSV_BYTE_ORDER_MARK,
  LIST_CSV_COLUMNS,
  type ListCsvColumn,
  type ListCsvRow,
  buildCsv,
  buildListCsv,
  csvCell,
  csvDate,
  listCsvContentDisposition,
  listCsvFilename,
} from './list-csv';

const LABELS: Record<ListCsvColumn, string> = {
  name: 'Name',
  address: 'Address',
  city: 'City',
  province: 'Province',
  postalCode: 'Postal code',
  phone: 'Phone',
  email: 'Email',
  website: 'Website',
  ownership: 'Ownership',
  dso: 'DSO',
  dentists: 'Dentists',
  operatories: 'Operatories',
  yearOpened: 'Year opened',
  dateAdded: 'Date added',
  note: 'Note',
};

const HEADER =
  'Name,Address,City,Province,Postal code,Phone,Email,Website,Ownership,DSO,Dentists,Operatories,Year opened,Date added,Note';

function row(patch: Partial<ListCsvRow> = {}): ListCsvRow {
  return {
    name: 'Academy Dental',
    addressLine1: '1195 Fort St',
    addressLine2: null,
    city: 'Victoria',
    province: 'BC',
    postalCode: 'V8V 3L1',
    phone: '(778) 401-4064',
    email: 'hello@academydental.example',
    website: 'https://academydental.example',
    ownership: 'Independent',
    dso: null,
    dentists: 4,
    operatories: 9,
    yearOpened: 1998,
    addedAt: '2026-12-10T18:30:00.000Z',
    note: null,
    ...patch,
  };
}

/** The file's data lines, without the byte order mark and the last CRLF. */
function lines(csv: string): string[] {
  return csv.slice(1).split('\r\n').slice(0, -1);
}

describe('csvCell', () => {
  it('writes plain text as it is', () => {
    expect(csvCell('Academy Dental')).toBe('Academy Dental');
    expect(csvCell('(778) 401-4064')).toBe('(778) 401-4064');
    expect(csvCell('250-338-9085')).toBe('250-338-9085');
  });

  it('writes nothing for an unknown value', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
    expect(csvCell('')).toBe('');
  });

  it('writes numbers bare, zero included', () => {
    expect(csvCell(4)).toBe('4');
    expect(csvCell(0)).toBe('0');
    expect(csvCell(1998)).toBe('1998');
    expect(csvCell(Number.NaN)).toBe('');
  });

  it('quotes a cell with a comma', () => {
    expect(csvCell('Smith, Jones & Co')).toBe('"Smith, Jones & Co"');
  });

  it('quotes a cell with a double quote and doubles it', () => {
    expect(csvCell('The "Best" Dental')).toBe('"The ""Best"" Dental"');
  });

  it('quotes a cell with a line break', () => {
    expect(csvCell('Line one\nLine two')).toBe('"Line one\nLine two"');
    expect(csvCell('Line one\r\nLine two')).toBe('"Line one\r\nLine two"');
  });

  it('quotes a cell with a space at either end', () => {
    expect(csvCell(' padded')).toBe('" padded"');
    expect(csvCell('padded ')).toBe('"padded "');
  });

  it('keeps accents as they are', () => {
    expect(csvCell('Clinique dentaire Château Frontenac')).toBe(
      'Clinique dentaire Château Frontenac',
    );
  });

  describe('formula injection', () => {
    it.each([
      ['=1+1', "'=1+1"],
      ['+1 416 555 0100', "'+1 416 555 0100"],
      ['-2+3', "'-2+3"],
      ['@SUM(A1:A9)', "'@SUM(A1:A9)"],
    ])('prefixes %j with a single quote', (value, expected) => {
      expect(csvCell(value)).toBe(expected);
    });

    it('prefixes a leading tab or carriage return, then quotes the cell', () => {
      expect(csvCell('\t=1+1')).toBe('"\'\t=1+1"');
      expect(csvCell('\r=1+1')).toBe('"\'\r=1+1"');
    });

    it('prefixes before quoting, so the quote sits inside the cell', () => {
      expect(csvCell('=HYPERLINK("http://evil.example","Click")')).toBe(
        '"\'=HYPERLINK(""http://evil.example"",""Click"")"',
      );
      expect(csvCell('=cmd|\' /C calc\'!A0, "x"')).toBe(
        '"\'=cmd|\' /C calc\'!A0, ""x"""',
      );
    });

    it('leaves a sign that is not first alone', () => {
      expect(csvCell('1-800-555-0100')).toBe('1-800-555-0100');
      expect(csvCell('info@clinic.example')).toBe('info@clinic.example');
      expect(csvCell('A=B')).toBe('A=B');
    });

    it('never prefixes a number, negative or not', () => {
      expect(csvCell(-3)).toBe('-3');
    });
  });
});

describe('buildCsv', () => {
  it('opens on the byte order mark and ends every row with CRLF', () => {
    const csv = buildCsv(['A', 'B'], [['1', '2']]);

    expect(csv).toBe('\uFEFFA,B\r\n1,2\r\n');
    expect(csv.startsWith(CSV_BYTE_ORDER_MARK)).toBe(true);
  });

  it('encodes the byte order mark as EF BB BF', () => {
    const bytes = new TextEncoder().encode(buildCsv(['A'], []));

    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes[3]).toBe('A'.charCodeAt(0));
  });

  it('guards and quotes header cells too', () => {
    expect(lines(buildCsv(['=A', 'B, C'], []))).toEqual(['\'=A,"B, C"']);
  });
});

describe('buildListCsv', () => {
  it('writes the header alone for a list with no practices', () => {
    expect(buildListCsv([], LABELS)).toBe(`\uFEFF${HEADER}\r\n`);
  });

  it('has one label per column, in file order', () => {
    expect(LIST_CSV_COLUMNS).toHaveLength(15);
    expect(lines(buildListCsv([], LABELS))[0]).toBe(HEADER);
  });

  it('writes one row per practice, in the order given', () => {
    const csv = buildListCsv(
      [row(), row({ name: 'Alces Dental', phone: null, dentists: null })],
      LABELS,
    );

    expect(lines(csv)).toEqual([
      HEADER,
      'Academy Dental,1195 Fort St,Victoria,BC,V8V 3L1,(778) 401-4064,hello@academydental.example,https://academydental.example,Independent,,4,9,1998,2026-12-10,',
      'Alces Dental,1195 Fort St,Victoria,BC,V8V 3L1,,hello@academydental.example,https://academydental.example,Independent,,,9,1998,2026-12-10,',
    ]);
  });

  it('joins the two address lines and quotes the result', () => {
    const [, line] = lines(
      buildListCsv(
        [row({ addressLine1: '1195 Fort St ', addressLine2: ' Suite 200' })],
        LABELS,
      ),
    );

    expect(line).toContain(',"1195 Fort St, Suite 200",Victoria,');
  });

  it('guards every text column against formulas', () => {
    const [, line] = lines(
      buildListCsv(
        [
          row({
            name: '=HYPERLINK("http://evil.example")',
            addressLine1: '@home',
            city: '+City',
            phone: '+1 416 555 0100',
            email: '=email',
            website: '-site',
            dso: '@dso',
            note: '=1+1',
          }),
        ],
        LABELS,
      ),
    );

    expect(line).toBe(
      "\"'=HYPERLINK(\"\"http://evil.example\"\")\",'@home,'+City,BC,V8V 3L1,'+1 416 555 0100,'=email,'-site,Independent,'@dso,4,9,1998,2026-12-10,'=1+1",
    );
  });

  it('keeps a note with line breaks in one quoted cell', () => {
    const csv = buildListCsv(
      [row({ note: 'Called twice.\nAsk for "Dr. Lee", the owner' })],
      LABELS,
    );

    expect(
      csv.endsWith(',"Called twice.\nAsk for ""Dr. Lee"", the owner"\r\n'),
    ).toBe(true);
  });
});

describe('csvDate', () => {
  it('writes the day of a timestamp', () => {
    expect(csvDate('2026-12-10T18:30:00.000Z')).toBe('2026-12-10');
    expect(csvDate('2026-12-10T23:59:59+00:00')).toBe('2026-12-10');
  });

  it('writes nothing for a value that is not a date', () => {
    expect(csvDate('')).toBe('');
    expect(csvDate('soon')).toBe('');
  });
});

describe('listCsvFilename', () => {
  it('slugs the list name', () => {
    expect(listCsvFilename('Calgary leads')).toBe('calgary-leads.csv');
    expect(listCsvFilename('  Q1 / 2027: Top 50!  ')).toBe(
      'q1-2027-top-50.csv',
    );
  });

  it('folds accents', () => {
    expect(listCsvFilename('Montréal été')).toBe('montreal-ete.csv');
  });

  it('falls back when nothing usable is left', () => {
    expect(listCsvFilename('!!!')).toBe('list.csv');
    expect(listCsvFilename('日本')).toBe('list.csv');
  });

  it('holds the name to 60 characters and never ends on a hyphen', () => {
    const name = listCsvFilename(`${'a'.repeat(59)} b c`);

    expect(name).toBe(`${'a'.repeat(59)}.csv`);
  });

  it('cannot carry a path, a quote or a header break', () => {
    expect(listCsvFilename('../../etc/passwd')).toBe('etc-passwd.csv');
    expect(listCsvFilename('a"\r\nSet-Cookie: x=1')).toBe(
      'a-set-cookie-x-1.csv',
    );
  });
});

describe('listCsvContentDisposition', () => {
  it('is an attachment with the slugged name', () => {
    expect(listCsvContentDisposition('Calgary leads')).toBe(
      'attachment; filename="calgary-leads.csv"',
    );
  });
});
