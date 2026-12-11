import { describe, expect, it } from 'vitest';

import {
  errorPreview,
  formatDuration,
  hasRunningRun,
  likePattern,
  readMode,
  readStatus,
  researchFunctionUrl,
  researchSummary,
} from './research';

describe('researchSummary', () => {
  // Local time: midnight is the viewer's own.
  const now = new Date(2026, 11, 10, 15, 0, 0);
  const today = (h: number) => new Date(2026, 11, 10, h, 0, 0).toISOString();
  const yesterday = new Date(2026, 11, 9, 23, 0, 0).toISOString();

  it('counts today, running now and the failures of today', () => {
    expect(
      researchSummary(
        [
          { status: 'running', started_at: today(14) },
          { status: 'succeeded', started_at: today(9) },
          { status: 'failed', started_at: today(1) },
          { status: 'stalled', started_at: today(0) },
          { status: 'failed', started_at: yesterday },
          { status: 'succeeded', started_at: yesterday },
        ],
        now,
      ),
    ).toEqual({ today: 4, running: 1, failedToday: 2 });
  });

  it('counts a run still running from yesterday as running', () => {
    expect(
      researchSummary([{ status: 'running', started_at: yesterday }], now),
    ).toEqual({ today: 0, running: 1, failedToday: 0 });
  });

  it('is all zero with no runs', () => {
    expect(researchSummary([], now)).toEqual({
      today: 0,
      running: 0,
      failedToday: 0,
    });
  });
});

describe('hasRunningRun', () => {
  it('is true only while a run is running (not stalled)', () => {
    expect(
      hasRunningRun([{ status: 'succeeded' }, { status: 'running' }]),
    ).toBe(true);
    expect(hasRunningRun([{ status: 'stalled' }, { status: 'failed' }])).toBe(
      false,
    );
    expect(hasRunningRun([])).toBe(false);
  });
});

describe('formatDuration', () => {
  it('reads seconds, minutes and hours', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(44_600)).toBe('45s');
    expect(formatDuration(125_000)).toBe('2m 05s');
    expect(formatDuration(3_780_000)).toBe('1h 03m');
  });

  it('is null without a duration', () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(undefined)).toBeNull();
    expect(formatDuration(-1)).toBeNull();
  });
});

describe('readStatus / readMode', () => {
  it('keeps known values and maps the rest', () => {
    expect(readStatus('stalled')).toBe('stalled');
    expect(readStatus('queued')).toBe('failed');
    expect(readStatus(null)).toBe('failed');
    expect(readMode('quick')).toBe('quick');
    expect(readMode('half')).toBe('full');
  });
});

describe('researchFunctionUrl', () => {
  it('points at the stack the app uses', () => {
    expect(researchFunctionUrl('http://127.0.0.1:54321')).toBe(
      'http://127.0.0.1:54321/functions/v1/research-practice',
    );
    expect(researchFunctionUrl('https://abc.supabase.co/')).toBe(
      'https://abc.supabase.co/functions/v1/research-practice',
    );
  });
});

describe('likePattern', () => {
  it('wraps the trimmed query and escapes pattern characters', () => {
    expect(likePattern('  tamarack ')).toBe('%tamarack%');
    expect(likePattern('100%_smile\\')).toBe('%100\\%\\_smile\\\\%');
  });
});

describe('errorPreview', () => {
  it('takes the first line and cuts it', () => {
    expect(errorPreview('practices update: boom\nstack')).toBe(
      'practices update: boom',
    );
    expect(errorPreview('x'.repeat(100), 20)).toBe(`${'x'.repeat(17)}...`);
    expect(errorPreview('  ')).toBeNull();
    expect(errorPreview(null)).toBeNull();
  });
});
