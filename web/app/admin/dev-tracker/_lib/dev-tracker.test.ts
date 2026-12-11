import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DEV_VIEW,
  type DevTicket,
  areaGroupOf,
  devCounts,
  groupByArea,
  parseTicketText,
  questionsForCooper,
  readFollowUps,
  ticketVisible,
  waitingFollowUps,
  withCooperFollowUp,
} from './dev-tracker';

function ticket(patch: Partial<DevTicket>): DevTicket {
  return {
    id: 't1-a',
    num: 1,
    area: 'Billing',
    title: 'Promo box',
    ask: 'Fix the promo box',
    changed: '',
    check_steps: '',
    status: 'Requested',
    created_by: 'Claude',
    owner: null,
    step: null,
    follow_ups: [],
    created_at: '2026-12-08T00:00:00Z',
    updated_at: '2026-12-08T00:00:00Z',
    ...patch,
  };
}

describe('ticketVisible', () => {
  it('shows open work by default and hides done and parked', () => {
    expect(ticketVisible(ticket({}), DEFAULT_DEV_VIEW)).toBe(true);
    expect(
      ticketVisible(ticket({ status: 'Needs review' }), DEFAULT_DEV_VIEW),
    ).toBe(true);
    expect(ticketVisible(ticket({ status: 'Done' }), DEFAULT_DEV_VIEW)).toBe(
      false,
    );
    expect(ticketVisible(ticket({ status: 'Parked' }), DEFAULT_DEV_VIEW)).toBe(
      false,
    );
  });

  it('narrows to one area', () => {
    const view = { ...DEFAULT_DEV_VIEW, area: 'Billing' };
    expect(ticketVisible(ticket({}), view)).toBe(true);
    expect(ticketVisible(ticket({ area: 'Market Map' }), view)).toBe(false);
  });

  it('searches every word across the text, follow-ups and #N', () => {
    const t = ticket({
      num: 437,
      follow_ups: [
        { text: 'Safari or Chrome?', by: 'Claude', at: '', answered: false },
      ],
    });
    const view = (search: string) => ({ ...DEFAULT_DEV_VIEW, search });
    expect(ticketVisible(t, view('#437'))).toBe(true);
    expect(ticketVisible(t, view('promo chrome'))).toBe(true);
    expect(ticketVisible(t, view('promo firefox'))).toBe(false);
  });

  it('lists the tickets with a question for Cooper', () => {
    const view = { ...DEFAULT_DEV_VIEW, show: 'questions' as const };
    const asked = ticket({
      status: 'Needs review',
      follow_ups: [
        { text: 'Which browser?', by: 'Claude', at: '', answered: false },
      ],
    });
    expect(ticketVisible(asked, view)).toBe(true);
    expect(ticketVisible(ticket({}), view)).toBe(false);
  });
});

describe('follow-ups', () => {
  it('counts Cooper follow-ups waiting on Claude', () => {
    expect(
      waitingFollowUps(
        ticket({
          follow_ups: [
            { text: 'a', by: 'Cooper', at: '', answered: true },
            { text: 'b', by: 'Cooper', at: '', answered: false },
          ],
        }),
      ),
    ).toBe(1);
  });

  it('counts Claude questions since Cooper last wrote', () => {
    const asked = ticket({
      follow_ups: [
        { text: 'q1', by: 'Claude', at: '', answered: false },
        { text: 'answer', by: 'Cooper', at: '', answered: false },
        { text: 'q2', by: 'Claude', at: '', answered: false },
      ],
    });
    expect(questionsForCooper(asked)).toBe(1);
    expect(
      questionsForCooper(
        ticket({
          follow_ups: [
            { text: 'q', by: 'Claude', at: '', answered: false },
            { text: 'a', by: 'Cooper', at: '', answered: false },
          ],
        }),
      ),
    ).toBe(0);
  });

  it('sends a built ticket back to Requested on a follow-up', () => {
    const next = withCooperFollowUp(
      ticket({ status: 'Needs review' }),
      'Still broken',
      '2026-12-09T00:00:00Z',
    );
    expect(next.status).toBe('Requested');
    expect(next.follow_ups.at(-1)).toEqual({
      text: 'Still broken',
      by: 'Cooper',
      at: '2026-12-09T00:00:00Z',
      answered: false,
    });
    expect(
      withCooperFollowUp(ticket({ status: 'In progress' }), 'x', 'y').status,
    ).toBe('In progress');
  });

  it('reads stored follow-ups, dropping malformed ones', () => {
    expect(
      readFollowUps([
        { text: 'ok', by: 'Cooper', at: 'x', answered: true },
        { by: 'Claude' },
        'junk',
      ]),
    ).toEqual([{ text: 'ok', by: 'Cooper', at: 'x', answered: true }]);
    expect(readFollowUps(null)).toEqual([]);
  });
});

describe('groupByArea', () => {
  it('orders areas as listed, unknown ones last under Other', () => {
    const sections = groupByArea([
      ticket({ id: 'a', area: 'Billing' }),
      ticket({ id: 'b', area: 'Overview' }),
      ticket({ id: 'c', area: 'Zebra' }),
      ticket({ id: 'd', area: 'Launch Day' }),
      ticket({ id: 'e', area: 'Practice Map' }),
    ]);
    expect(sections.map((s) => [s.area, s.group])).toEqual([
      ['Overview', 'App'],
      ['Practice Map', 'Practices'],
      ['Billing', 'Account'],
      ['Launch Day', 'Other'],
      ['Zebra', 'Other'],
    ]);
    expect(areaGroupOf('Launch Day')).toBe('Other');
    expect(areaGroupOf('Sign-in')).toBe('App');
  });

  it('reads steps in order, the rest newest first', () => {
    const [steps] = groupByArea([
      ticket({ id: 's2', area: 'Launch Day', step: 2 }),
      ticket({ id: 's1', area: 'Launch Day', step: 1 }),
    ]);
    expect(steps!.tickets.map((t) => t.id)).toEqual(['s1', 's2']);
    const [recent] = groupByArea([
      ticket({ id: 'old', updated_at: '2026-12-01T00:00:00Z' }),
      ticket({ id: 'new', updated_at: '2026-12-08T00:00:00Z' }),
    ]);
    expect(recent!.tickets.map((t) => t.id)).toEqual(['new', 'old']);
  });
});

describe('devCounts', () => {
  it('counts open, review, done, questions and waiting follow-ups', () => {
    expect(
      devCounts([
        ticket({ status: 'Requested' }),
        ticket({
          status: 'Needs review',
          follow_ups: [{ text: 'q', by: 'Claude', at: '', answered: false }],
        }),
        ticket({
          status: 'Done',
          follow_ups: [{ text: 'f', by: 'Cooper', at: '', answered: false }],
        }),
      ]),
    ).toEqual({ open: 2, review: 1, questions: 1, waiting: 1, done: 1 });
  });
});

describe('parseTicketText', () => {
  it('reads headings, steps, bullets and paragraphs', () => {
    expect(
      parseTicketText('## Web\nIt works.\n- one\n- two\n\n### Step 1\nDone'),
    ).toEqual([
      { kind: 'heading', text: 'Web' },
      { kind: 'paragraph', text: 'It works.' },
      { kind: 'list', items: ['one', 'two'] },
      { kind: 'step', text: 'Step 1' },
      { kind: 'paragraph', text: 'Done' },
    ]);
  });
});
