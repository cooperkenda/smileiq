import { describe, expect, it } from 'vitest';

import { parsePracticeHours } from './practice-hours';

describe('parsePracticeHours', () => {
  it('returns null when no hours are recorded', () => {
    expect(parsePracticeHours(null)).toBeNull();
    expect(parsePracticeHours(undefined)).toBeNull();
    expect(parsePracticeHours('9 to 5')).toBeNull();
    expect(parsePracticeHours([['08:00', '17:00']])).toBeNull();
  });

  it('lists every day of the week in order, closed when missing', () => {
    const week = parsePracticeHours({
      mon: [['08:00', '17:00']],
      sat: [],
    });

    expect(week?.map((entry) => entry.day)).toEqual([
      'mon',
      'tue',
      'wed',
      'thu',
      'fri',
      'sat',
      'sun',
    ]);
    expect(week?.[0]?.ranges).toEqual([['08:00', '17:00']]);
    expect(week?.[1]?.ranges).toEqual([]);
    expect(week?.[5]?.ranges).toEqual([]);
  });

  it('keeps split days as several ranges', () => {
    const week = parsePracticeHours({
      tue: [
        ['08:00', '12:00'],
        ['13:00', '19:00'],
      ],
    });

    expect(week?.[1]?.ranges).toEqual([
      ['08:00', '12:00'],
      ['13:00', '19:00'],
    ]);
  });

  it('drops malformed entries and reads the day as closed', () => {
    const week = parsePracticeHours({
      mon: 'closed',
      tue: [['08:00'], 'x', null, [8, 17], ['09:00', '17:00', 'extra']],
      wed: { open: '08:00' },
    });

    expect(week?.[0]?.ranges).toEqual([]);
    expect(week?.[1]?.ranges).toEqual([['09:00', '17:00']]);
    expect(week?.[2]?.ranges).toEqual([]);
  });

  it('reads an empty object as a week of closed days, not as no hours', () => {
    const week = parsePracticeHours({});

    expect(week).toHaveLength(7);
    expect(week?.every((entry) => entry.ranges.length === 0)).toBe(true);
  });
});
