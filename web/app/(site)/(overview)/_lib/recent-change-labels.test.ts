import { describe, expect, it } from 'vitest';

import {
  bulkHref,
  dayLabel,
  describeBulk,
  describeEvent,
  eventTimeLabel,
  practiceHref,
  sourceLabel,
} from './recent-change-labels';
import type { BulkFeedRow, PracticeEventRecord } from './recent-changes';

const PASSION = {
  id: 'dso-passion',
  name: 'Passion Dental Group',
  slug: 'passion-dental-group',
};
const OTHER = { id: 'dso-other', name: 'Other Group', slug: 'other-group' };

function event(overrides: Partial<PracticeEventRecord>): PracticeEventRecord {
  return {
    id: 'event-1',
    type: 'added',
    occurredAt: '2026-12-10T15:00:00.000Z',
    practice: {
      id: 'p1',
      name: 'Smile Co',
      slug: 'smile-co',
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

function bulk(overrides: Partial<BulkFeedRow>): BulkFeedRow {
  return {
    kind: 'bulk',
    key: 'k',
    day: '2026-12-10',
    occurredAt: '2026-12-10T15:00:00.000Z',
    type: 'added',
    count: 70,
    dso: null,
    source: null,
    newStatus: null,
    place: null,
    states: ['AB', 'ON'],
    ...overrides,
  };
}

describe('describeEvent', () => {
  it('says what was added', () => {
    expect(describeEvent(event({}))).toEqual({ key: 'event.added' });
    expect(describeEvent(event({ newDso: PASSION }))).toEqual({
      key: 'event.addedDso',
      values: { dso: 'Passion Dental Group' },
    });
  });

  it('says who owns it now', () => {
    const changed = (overrides: Partial<PracticeEventRecord>) =>
      describeEvent(event({ type: 'ownership_changed', ...overrides }));

    expect(changed({ newOwnershipType: 'dso', newDso: PASSION })).toEqual({
      key: 'event.nowOwnedBy',
      values: { dso: 'Passion Dental Group' },
    });
    expect(
      changed({ newOwnershipType: 'dso', oldDso: OTHER, newDso: PASSION }),
    ).toEqual({
      key: 'event.ownerChanged',
      values: { dso: 'Passion Dental Group', previous: 'Other Group' },
    });
    expect(
      changed({ newOwnershipType: 'independent', oldDso: PASSION }),
    ).toEqual({
      key: 'event.independentFrom',
      values: { previous: 'Passion Dental Group' },
    });
    expect(changed({ newOwnershipType: 'independent' })).toEqual({
      key: 'event.nowIndependent',
    });
    expect(changed({ newOwnershipType: 'group' })).toEqual({
      key: 'event.nowGroup',
    });
    expect(changed({ newOwnershipType: 'unknown' })).toEqual({
      key: 'event.ownershipUnknown',
    });
    // The same DSO, a new ownership type.
    expect(
      changed({ newOwnershipType: 'dso', oldDso: PASSION, newDso: PASSION }),
    ).toEqual({
      key: 'event.nowDso',
    });
  });

  it('says closed, reopened and the rest', () => {
    const status = (
      oldStatus: PracticeEventRecord['oldStatus'],
      newStatus: PracticeEventRecord['newStatus'],
    ) =>
      describeEvent(event({ type: 'status_changed', oldStatus, newStatus }))
        .key;

    expect(status('active', 'closed')).toBe('event.closed');
    expect(status('closed', 'active')).toBe('event.reopened');
    expect(status('inactive', 'active')).toBe('event.reopened');
    expect(status('unknown', 'active')).toBe('event.active');
    expect(status('active', 'inactive')).toBe('event.inactive');
    expect(status('active', 'unknown')).toBe('event.statusUnknown');
  });

  it('says details refreshed', () => {
    expect(describeEvent(event({ type: 'researched' }))).toEqual({
      key: 'event.researched',
    });
  });
});

describe('describeBulk', () => {
  it('names the DSO of a bulk load', () => {
    expect(describeBulk(bulk({ dso: PASSION }))).toEqual({
      key: 'bulk.addedDso',
      values: { count: 70, dso: 'Passion Dental Group' },
    });
    expect(describeBulk(bulk({}))).toEqual({
      key: 'bulk.added',
      values: { count: 70 },
    });
  });

  it('covers every type', () => {
    expect(
      describeBulk(bulk({ type: 'ownership_changed', dso: OTHER })).key,
    ).toBe('bulk.nowOwnedBy');
    expect(describeBulk(bulk({ type: 'ownership_changed' })).key).toBe(
      'bulk.ownership',
    );
    expect(
      describeBulk(bulk({ type: 'status_changed', newStatus: 'closed' })).key,
    ).toBe('bulk.closed');
    expect(
      describeBulk(bulk({ type: 'status_changed', newStatus: 'active' })).key,
    ).toBe('bulk.status');
    expect(describeBulk(bulk({ type: 'researched' })).key).toBe(
      'bulk.researched',
    );
  });
});

describe('links', () => {
  it('links a practice by slug', () => {
    expect(practiceHref({ slug: 'smile-co' })).toBe('/practices/smile-co');
    expect(practiceHref({ slug: null })).toBeNull();
  });

  it('links a bulk row to its DSO, its one province, or the list', () => {
    expect(bulkHref(bulk({ dso: PASSION }))).toBe('/dsos/passion-dental-group');
    expect(bulkHref(bulk({ states: ['AB'] }))).toBe('/practices?state=AB');
    expect(bulkHref(bulk({ states: ['AB', 'ON'] }))).toBe('/practices');
    expect(
      bulkHref(bulk({ dso: { ...PASSION, slug: null }, states: ['AB'] })),
    ).toBe('/practices?state=AB');
  });

  it('reads a source tag as words', () => {
    expect(sourceLabel('ada_find_a_dentist')).toBe('Ada Find A Dentist');
    expect(sourceLabel(null)).toBeNull();
  });
});

describe('dayLabel', () => {
  const now = new Date('2026-12-10T15:00:00Z');

  it('says today and yesterday', () => {
    expect(dayLabel('2026-12-10', now, 'UTC')).toEqual({ key: 'today' });
    expect(dayLabel('2026-12-09', now, 'UTC')).toEqual({ key: 'yesterday' });
  });

  it('names an older day, with the year only when not this year', () => {
    expect(dayLabel('2026-12-08', now, 'UTC')).toEqual({
      text: 'Tuesday, December 8',
    });
    expect(dayLabel('2025-08-13', now, 'UTC')).toEqual({
      text: 'Wednesday, August 13, 2025',
    });
  });

  it('crosses a month', () => {
    expect(
      dayLabel('2026-11-30', new Date('2026-12-01T15:00:00Z'), 'UTC'),
    ).toEqual({
      key: 'yesterday',
    });
  });
});

describe('eventTimeLabel', () => {
  const now = new Date('2026-12-10T15:00:00Z');

  it('is relative today', () => {
    expect(eventTimeLabel('2026-12-10T14:59:40Z', now, 'UTC')).toBe('now');
    expect(eventTimeLabel('2026-12-10T14:55:00Z', now, 'UTC')).toBe(
      '5 mins ago',
    );
    expect(eventTimeLabel('2026-12-10T12:00:00Z', now, 'UTC')).toBe(
      '3 hrs ago',
    );
  });

  it('is the time of day before today', () => {
    expect(eventTimeLabel('2026-12-08T10:02:00Z', now, 'UTC')).toBe(
      '10:02 a.m.',
    );
  });
});
