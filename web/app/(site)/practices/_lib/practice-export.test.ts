import { describe, expect, it } from 'vitest';

import {
  buildPracticesCsv,
  practicesCsvFilename,
  toCsvCell,
} from './practice-export';
import type { PracticePoint } from './practice-point';

function point(overrides: Partial<PracticePoint> = {}): PracticePoint {
  return {
    id: 'p1',
    slug: 'p1',
    name: 'Bright Smiles',
    ownershipType: 'unknown',
    status: 'active',
    dso: null,
    addressLine1: null,
    city: null,
    state: null,
    postalCode: null,
    latitude: null,
    longitude: null,
    domain: null,
    website: null,
    phone: null,
    dentistCount: null,
    operatoryCount: null,
    openedYear: null,
    acceptingNewPatients: null,
    specialties: [],
    currentPms: null,
    rating: null,
    keyContact: null,
    latestSignal: null,
    lastVerifiedAt: null,
    ...overrides,
  };
}

const HEADER =
  'Name,Address,City,Province,Postal code,Phone,Website,Ownership,DSO,' +
  'Dentists,Operatories,Year opened,Rating,Review count,Key contact,' +
  'Key contact role,Last verified';

/** The file's lines, without the BOM and the final line break. */
function lines(csv: string): string[] {
  return csv.slice(1).replace(/\r\n$/, '').split('\r\n');
}

describe('toCsvCell', () => {
  it('writes nothing for a missing value', () => {
    expect(toCsvCell(null)).toBe('');
    expect(toCsvCell(undefined)).toBe('');
  });

  it('leaves plain text and numbers as they are', () => {
    expect(toCsvCell('Calgary')).toBe('Calgary');
    expect(toCsvCell(4.5)).toBe('4.5');
    expect(toCsvCell(0)).toBe('0');
  });

  it('quotes a cell holding a comma, quote or line break', () => {
    expect(toCsvCell('Smith, Jones')).toBe('"Smith, Jones"');
    expect(toCsvCell('The "Best" Clinic')).toBe('"The ""Best"" Clinic"');
    expect(toCsvCell('Suite 2\nFloor 3')).toBe('"Suite 2\nFloor 3"');
    expect(toCsvCell('a\r\nb')).toBe('"a\r\nb"');
  });

  it.each(['=', '+', '-', '@', '\t', '\r'])(
    'prefixes a quote mark to a cell starting with %j',
    (start) => {
      const cell = toCsvCell(`${start}SUM(A1)`);

      expect(cell.replace(/^"/, '').startsWith(`'${start}`)).toBe(true);
    },
  );

  it('guards a formula and still quotes it when needed', () => {
    expect(toCsvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
  });

  it('guards a negative number too', () => {
    expect(toCsvCell(-3)).toBe("'-3");
  });
});

describe('buildPracticesCsv', () => {
  it('starts with a UTF-8 byte order mark and ends lines with CRLF', () => {
    const csv = buildPracticesCsv([]);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toBe(`\uFEFF${HEADER}\r\n`);
  });

  it('writes one row per practice with every column in order', () => {
    const csv = buildPracticesCsv([
      point({
        name: 'Airdrie Family Dentists',
        addressLine1: '5121, 403 MacKenzie Way SW',
        city: 'Airdrie',
        state: 'AB',
        postalCode: 'T4B 3V7',
        phone: '403-980-2622',
        website: 'https://example.com',
        ownershipType: 'dso',
        dso: { id: 'd1', name: 'Passion Dental Group', slug: null },
        dentistCount: 4,
        operatoryCount: 9,
        openedYear: 2004,
        rating: { platform: 'google', rating: 4.7, reviewCount: 1080 },
        keyContact: {
          name: 'Ana Ruiz',
          role: 'Office manager',
          isOwner: false,
        },
        lastVerifiedAt: '2026-12-10T15:04:05Z',
      }),
    ]);

    expect(lines(csv)).toEqual([
      HEADER,
      'Airdrie Family Dentists,"5121, 403 MacKenzie Way SW",Airdrie,AB,' +
        'T4B 3V7,403-980-2622,https://example.com,DSO,Passion Dental Group,' +
        '4,9,2004,4.7,1080,' +
        'Ana Ruiz,Office manager,2026-12-10',
    ]);
  });

  it('leaves unknown values empty', () => {
    expect(lines(buildPracticesCsv([point()]))[1]).toBe(
      'Bright Smiles,,,,,,,Unknown,,,,,,,,,',
    );
  });

  it('names an owner with no recorded role "Owner"', () => {
    const [, row] = lines(
      buildPracticesCsv([
        point({ keyContact: { name: 'Dr Lee', role: null, isOwner: true } }),
      ]),
    );

    expect(row?.endsWith('Dr Lee,Owner,')).toBe(true);
  });

  it('keeps a recorded role over the owner flag', () => {
    const [, row] = lines(
      buildPracticesCsv([
        point({
          keyContact: { name: 'Dr Lee', role: 'Principal', isOwner: true },
        }),
      ]),
    );

    expect(row?.endsWith('Dr Lee,Principal,')).toBe(true);
  });

  it('leaves the role empty for a contact who is not the owner', () => {
    const [, row] = lines(
      buildPracticesCsv([
        point({ keyContact: { name: 'Sam', role: null, isOwner: false } }),
      ]),
    );

    expect(row?.endsWith('Sam,,')).toBe(true);
  });

  it('guards a practice name that would run as a formula', () => {
    const [, row] = lines(buildPracticesCsv([point({ name: '=cmd|calc' })]));

    expect(row?.startsWith("'=cmd|calc,")).toBe(true);
  });

  it('leaves an unreadable verification date empty', () => {
    const [, row] = lines(
      buildPracticesCsv([point({ lastVerifiedAt: 'not a date' })]),
    );

    expect(row?.endsWith(',')).toBe(true);
  });
});

describe('practicesCsvFilename', () => {
  it('names the file after the local calendar day, zero padded', () => {
    expect(practicesCsvFilename(new Date(2026, 0, 5, 23, 59))).toBe(
      'smileiq-practices-2026-01-05.csv',
    );
  });
});
