import { describe, expect, it } from 'vitest';

import {
  type BulkFeedRow,
  FEED_MAX_ROWS,
  FEED_PAGE_SIZE,
  type FeedRow,
  type PracticeEventRecord,
  dayKey,
  groupPracticeEvents,
  groupRowsByDay,
  parseRecentChangesParams,
  recentChangesHref,
  takeFeedPage,
} from './recent-changes';

const PASSION = {
  id: 'dso-passion',
  name: 'Passion Dental Group',
  slug: 'passion-dental-group',
};
const OTHER = { id: 'dso-other', name: 'Other Group', slug: 'other-group' };

let nextId = 0;

function event(
  overrides: Partial<PracticeEventRecord> = {},
): PracticeEventRecord {
  nextId += 1;

  return {
    id: `event-${String(nextId).padStart(4, '0')}`,
    type: 'added',
    occurredAt: '2026-12-10T15:00:00.000Z',
    practice: {
      id: `practice-${nextId}`,
      name: `Practice ${nextId}`,
      slug: `practice-${nextId}`,
      city: 'Calgary',
      state: 'AB',
      domain: null,
    },
    oldOwnershipType: null,
    newOwnershipType: 'independent',
    oldDso: null,
    newDso: null,
    oldStatus: null,
    newStatus: 'active',
    source: null,
    ...overrides,
  };
}

function many(count: number, overrides: Partial<PracticeEventRecord> = {}) {
  return Array.from({ length: count }, () => event(overrides));
}

describe('parseRecentChangesParams', () => {
  it('defaults to every type and one page', () => {
    expect(parseRecentChangesParams({})).toEqual({
      filter: 'all',
      rows: FEED_PAGE_SIZE,
    });
  });

  it('reads a known filter and ignores an unknown one', () => {
    expect(parseRecentChangesParams({ changes: 'ownership' }).filter).toBe(
      'ownership',
    );
    expect(parseRecentChangesParams({ changes: 'nope' }).filter).toBe('all');
    expect(
      parseRecentChangesParams({ changes: ['status', 'added'] }).filter,
    ).toBe('status');
  });

  it('rounds the row count up to whole pages, within bounds', () => {
    expect(parseRecentChangesParams({ changes_rows: '30' }).rows).toBe(30);
    expect(parseRecentChangesParams({ changes_rows: '16' }).rows).toBe(30);
    expect(parseRecentChangesParams({ changes_rows: '1' }).rows).toBe(
      FEED_PAGE_SIZE,
    );
    expect(parseRecentChangesParams({ changes_rows: '-40' }).rows).toBe(
      FEED_PAGE_SIZE,
    );
    expect(parseRecentChangesParams({ changes_rows: 'abc' }).rows).toBe(
      FEED_PAGE_SIZE,
    );
    expect(parseRecentChangesParams({ changes_rows: '99999' }).rows).toBe(
      FEED_MAX_ROWS,
    );
  });
});

describe('recentChangesHref', () => {
  it('leaves the defaults out', () => {
    expect(recentChangesHref({ filter: 'all', rows: FEED_PAGE_SIZE })).toBe(
      '/',
    );
  });

  it('writes the filter and a longer page', () => {
    expect(recentChangesHref({ filter: 'status', rows: 30 })).toBe(
      '/?changes=status&changes_rows=30',
    );
  });
});

describe('dayKey', () => {
  it('counts days in the given zone', () => {
    // 04:02 UTC on Dec 11 is the evening of Dec 10 in Toronto.
    expect(dayKey('2026-12-11T04:02:00Z', 'America/Toronto')).toBe(
      '2026-12-10',
    );
    expect(dayKey('2026-12-11T04:02:00Z', 'UTC')).toBe('2026-12-11');
  });
});

describe('groupPracticeEvents', () => {
  it('collapses a DSO bulk load into one row and keeps singles apart', () => {
    const passion = many(70, { newDso: PASSION, newOwnershipType: 'dso' });
    const single = event({ occurredAt: '2026-12-10T18:00:00.000Z' });

    const rows = groupPracticeEvents([...passion, single], { timeZone: 'UTC' });

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ kind: 'event', key: single.id });
    expect(rows[1]).toMatchObject({
      kind: 'bulk',
      type: 'added',
      count: 70,
      dso: PASSION,
      day: '2026-12-10',
    });
  });

  it('keeps a small group as separate rows', () => {
    const rows = groupPracticeEvents(many(4, { newDso: PASSION }), {
      timeZone: 'UTC',
    });

    expect(rows.map((row) => row.kind)).toEqual([
      'event',
      'event',
      'event',
      'event',
    ]);
  });

  it('groups untagged additions of one day, and names their one place', () => {
    const rows = groupPracticeEvents(
      many(6, {
        practice: { ...event().practice, city: 'Edmonton', state: 'AB' },
      }).map((item, index) => ({
        ...item,
        practice: { ...item.practice, id: `p${index}` },
      })),
      { timeZone: 'UTC' },
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      kind: 'bulk',
      count: 6,
      dso: null,
      place: { city: 'Edmonton', state: 'AB' },
      states: ['AB'],
    });
  });

  it('splits by DSO, by source and by day', () => {
    const rows = groupPracticeEvents(
      [
        ...many(5, { newDso: PASSION }),
        ...many(5, { newDso: OTHER }),
        ...many(5, { source: 'ada_find_a_dentist' }),
        ...many(5, {
          source: 'ada_find_a_dentist',
          occurredAt: '2026-12-09T15:00:00.000Z',
        }),
      ],
      { timeZone: 'UTC' },
    );

    const bulk = rows.filter((row): row is BulkFeedRow => row.kind === 'bulk');

    expect(bulk).toHaveLength(4);
    expect(bulk.map((row) => row.count)).toEqual([5, 5, 5, 5]);
    expect(new Set(bulk.map((row) => row.key)).size).toBe(4);
    expect(bulk.at(-1)).toMatchObject({
      day: '2026-12-09',
      source: 'ada_find_a_dentist',
    });
  });

  it('never merges different event types', () => {
    const rows = groupPracticeEvents(
      [
        ...many(3, { newDso: PASSION }),
        ...many(3, { type: 'ownership_changed', newDso: PASSION }),
      ],
      { timeZone: 'UTC' },
    );

    expect(rows.every((row) => row.kind === 'event')).toBe(true);
  });

  it('groups a DSO taking over many practices in a day', () => {
    const rows = groupPracticeEvents(
      many(8, {
        type: 'ownership_changed',
        oldOwnershipType: 'independent',
        newOwnershipType: 'dso',
        newDso: OTHER,
      }),
      { timeZone: 'UTC' },
    );

    expect(rows).toEqual([
      expect.objectContaining({
        kind: 'bulk',
        type: 'ownership_changed',
        count: 8,
        dso: OTHER,
      }),
    ]);
  });

  it('groups status changes by the status they moved to', () => {
    const rows = groupPracticeEvents(
      [
        ...many(5, {
          type: 'status_changed',
          oldStatus: 'active',
          newStatus: 'closed',
        }),
        ...many(2, {
          type: 'status_changed',
          oldStatus: 'closed',
          newStatus: 'active',
        }),
      ],
      { timeZone: 'UTC' },
    );

    expect(rows.filter((row) => row.kind === 'bulk')).toEqual([
      expect.objectContaining({ newStatus: 'closed', count: 5, dso: null }),
    ]);
    expect(rows.filter((row) => row.kind === 'event')).toHaveLength(2);
  });

  it('orders rows newest first, a bulk row by its newest event', () => {
    const early = event({ occurredAt: '2026-12-10T09:00:00.000Z' });
    const late = event({ occurredAt: '2026-12-10T20:00:00.000Z' });
    const bulk = [
      ...many(4, { newDso: PASSION, occurredAt: '2026-12-10T10:00:00.000Z' }),
      event({ newDso: PASSION, occurredAt: '2026-12-10T12:00:00.000Z' }),
    ];

    const rows = groupPracticeEvents([early, ...bulk, late], {
      timeZone: 'UTC',
    });

    expect(rows.map((row) => row.kind)).toEqual(['event', 'bulk', 'event']);
    expect(rows[1]!.occurredAt).toBe('2026-12-10T12:00:00.000Z');
  });

  it('uses the zone for the day a bulk load belongs to', () => {
    // 70 rows inserted at 04:02 UTC: one Toronto evening, not two days.
    const rows = groupPracticeEvents(
      [
        ...many(3, { newDso: PASSION, occurredAt: '2026-12-11T03:59:00.000Z' }),
        ...many(3, { newDso: PASSION, occurredAt: '2026-12-11T04:02:00.000Z' }),
      ],
      { timeZone: 'America/Toronto' },
    );

    expect(rows).toEqual([
      expect.objectContaining({ kind: 'bulk', count: 6, day: '2026-12-10' }),
    ]);
  });
});

describe('groupRowsByDay', () => {
  it('keeps the row order and starts a day at each new date', () => {
    const rows = groupPracticeEvents(
      [
        event({ occurredAt: '2026-12-10T20:00:00.000Z' }),
        event({ occurredAt: '2026-12-10T08:00:00.000Z' }),
        event({ occurredAt: '2026-12-08T08:00:00.000Z' }),
      ],
      { timeZone: 'UTC' },
    );

    const days = groupRowsByDay(rows, 'UTC');

    expect(days.map((day) => [day.day, day.rows.length])).toEqual([
      ['2026-12-10', 2],
      ['2026-12-08', 1],
    ]);
  });

  it('splits days in the zone it is given', () => {
    // 22:02 and 23:16 in Winnipeg on Dec 10; either side of midnight in Toronto.
    const rows = groupPracticeEvents(
      [
        event({ occurredAt: '2026-12-11T05:16:00.000Z' }),
        event({ occurredAt: '2026-12-11T04:02:00.000Z' }),
      ],
      { timeZone: 'UTC' },
    );

    expect(
      groupRowsByDay(rows, 'America/Winnipeg').map((day) => day.day),
    ).toEqual(['2026-12-10']);
    expect(
      groupRowsByDay(rows, 'America/Toronto').map((day) => day.day),
    ).toEqual(['2026-12-11', '2026-12-10']);
  });
});

describe('takeFeedPage', () => {
  const row = (day: string, index: number): FeedRow => ({
    kind: 'event',
    key: `${day}-${index}`,
    day,
    occurredAt: `${day}T12:00:00.000Z`,
    event: event(),
  });

  const rowsOf = (day: string, count: number) =>
    Array.from({ length: count }, (_, index) => row(day, index));

  it('shows everything when every event is read', () => {
    const result = takeFeedPage(rowsOf('2026-12-10', 3), {
      limit: 15,
      exhausted: true,
      oldestDayRead: '2026-12-10',
    });

    expect(result).toMatchObject({ hasMore: false, ready: true });
    expect(result.rows).toHaveLength(3);
  });

  it('cuts at the limit and says there is more', () => {
    const result = takeFeedPage(rowsOf('2026-12-10', 20), {
      limit: 15,
      exhausted: true,
      oldestDayRead: '2026-12-10',
    });

    expect(result).toMatchObject({ hasMore: true, ready: true });
    expect(result.rows).toHaveLength(15);
  });

  it('holds back the oldest day read until the rest of it is read', () => {
    const rows = [...rowsOf('2026-12-10', 10), ...rowsOf('2026-12-09', 10)];

    const result = takeFeedPage(rows, {
      limit: 15,
      exhausted: false,
      oldestDayRead: '2026-12-09',
    });

    expect(result).toMatchObject({ ready: false, hasMore: true });
    expect(result.rows).toHaveLength(10);
  });

  it('is ready once the final rows pass the limit', () => {
    const rows = [...rowsOf('2026-12-10', 16), ...rowsOf('2026-12-09', 3)];

    expect(
      takeFeedPage(rows, {
        limit: 15,
        exhausted: false,
        oldestDayRead: '2026-12-09',
      }),
    ).toMatchObject({ ready: true, hasMore: true });
  });
});
