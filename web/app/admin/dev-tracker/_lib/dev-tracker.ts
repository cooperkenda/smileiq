/**
 * The Dev Tracker's rules: the app's areas in Cooper's order, the statuses,
 * which tickets a view shows and how a ticket's text reads. Pure, so the
 * page and the tests share it. The tickets live in `public.dev_tickets`
 * (`supabase/schemas/30-dev-tracker.sql`).
 */

export const DEV_STATUSES = [
  'Requested',
  'In progress',
  'Needs review',
  'Done',
  'Parked',
] as const;

export type DevStatus = (typeof DEV_STATUSES)[number];

export interface DevFollowUp {
  text: string;
  by: 'Cooper' | 'Claude';
  at: string;
  answered: boolean;
}

export interface DevTicket {
  id: string;
  num: number;
  area: string;
  title: string;
  ask: string;
  changed: string;
  check_steps: string;
  status: string;
  created_by: string;
  owner: string | null;
  step: number | null;
  follow_ups: DevFollowUp[];
  created_at: string;
  updated_at: string;
}

/** The app's screens and features, grouped, in Cooper's order. */
export const DEV_AREA_GROUPS: readonly (readonly [
  string,
  readonly string[],
])[] = [
  [
    'App',
    [
      'Navigation',
      'Overview',
      'Shared Components',
      'Design System',
      'Sign-in',
      'Release & Deploy',
    ],
  ],
  [
    'Practices',
    ['Practice Explorer', 'Practice Map', 'Practice Profile', 'Lead Lists'],
  ],
  ['DSOs', ['DSO List', 'DSO Profile']],
  ['Market', ['Market Map']],
  [
    'Data',
    [
      'Data Model',
      'Data Loaders',
      'Provenance',
      'Research Pipeline',
      'Data Quality',
    ],
  ],
  ['Account', ['Accounts', 'Billing', 'Gating']],
  ['Admin', ['Admin Dashboard', 'Dev Tracker']],
];

/** A ticket whose area is on no list still shows, under Other. */
export const OTHER_AREA_GROUP = 'Other';

const GROUP_OF = new Map(
  DEV_AREA_GROUPS.flatMap(([group, areas]) =>
    areas.map((area) => [area, group] as const),
  ),
);

/** The group an area sits in (Other for one on no list). */
export function areaGroupOf(area: string): string {
  return GROUP_OF.get(area) ?? OTHER_AREA_GROUP;
}

/** Every listed area, in order. */
export const DEV_AREAS: readonly string[] = DEV_AREA_GROUPS.flatMap(
  ([, areas]) => areas,
);

const OPEN_STATUSES = new Set<string>([
  'Requested',
  'In progress',
  'Needs review',
]);

export function isOpenStatus(status: string): boolean {
  return OPEN_STATUSES.has(status);
}

/** The status pill's dot, or none (Parked). */
export function statusDotClass(status: string): string | false {
  switch (status) {
    case 'Requested':
      return 'bg-muted-foreground';
    case 'In progress':
      return 'bg-brand-progress';
    case 'Needs review':
      return 'bg-warning';
    case 'Done':
      return 'bg-brand-success';
    default:
      return false;
  }
}

/** Cooper's follow-ups still waiting on Claude. */
export function waitingFollowUps(
  ticket: Pick<DevTicket, 'follow_ups'>,
): number {
  return ticket.follow_ups.filter((f) => f.by === 'Cooper' && !f.answered)
    .length;
}

/** Claude's questions Cooper hasn't answered (a newer follow-up of his
 * answers them). */
export function questionsForCooper(
  ticket: Pick<DevTicket, 'follow_ups'>,
): number {
  let open = 0;
  for (const f of ticket.follow_ups) {
    if (f.by === 'Claude') open += 1;
    else open = 0;
  }
  return open;
}

/** Which tickets a view shows: the status slice, then everything else. */
export type DevShow =
  'open' | 'review' | 'questions' | 'done' | 'parked' | 'all';

export interface DevView {
  show: DevShow;
  area: string | null;
  search: string;
}

export const DEFAULT_DEV_VIEW: DevView = {
  show: 'open',
  area: null,
  search: '',
};

function inShow(ticket: DevTicket, show: DevShow): boolean {
  switch (show) {
    case 'open':
      return isOpenStatus(ticket.status);
    case 'review':
      return ticket.status === 'Needs review';
    case 'questions':
      return questionsForCooper(ticket) > 0 && ticket.status !== 'Done';
    case 'done':
      return ticket.status === 'Done';
    case 'parked':
      return ticket.status === 'Parked';
    case 'all':
      return true;
  }
}

/** Every word of the search appears in the ticket's text or its `#N`. */
function matchesSearch(ticket: DevTicket, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = [
    `#${ticket.num}`,
    ticket.title,
    ticket.ask,
    ticket.changed,
    ticket.check_steps,
    ticket.area,
    ticket.owner ?? '',
    ...ticket.follow_ups.map((f) => f.text),
  ]
    .join(' ')
    .toLowerCase();
  return words.every((word) => hay.includes(word));
}

export function ticketVisible(ticket: DevTicket, view: DevView): boolean {
  if (!inShow(ticket, view.show)) return false;
  if (view.area && ticket.area !== view.area) return false;
  return matchesSearch(ticket, view.search);
}

export interface DevAreaSection {
  area: string;
  group: string;
  tickets: DevTicket[];
}

/**
 * The shown tickets under their areas, in the areas' order (then any area on
 * no list, by name); numbered steps in their order, the rest most recently
 * changed first.
 */
export function groupByArea(tickets: readonly DevTicket[]): DevAreaSection[] {
  const byArea = new Map<string, DevTicket[]>();
  for (const ticket of tickets) {
    const list = byArea.get(ticket.area) ?? [];
    list.push(ticket);
    byArea.set(ticket.area, list);
  }
  const unlisted = [...byArea.keys()]
    .filter((area) => !GROUP_OF.has(area))
    .sort((a, b) => a.localeCompare(b));
  return [...DEV_AREAS, ...unlisted]
    .filter((area) => byArea.has(area))
    .map((area) => ({
      area,
      group: areaGroupOf(area),
      tickets: byArea
        .get(area)!
        .sort((a, b) =>
          a.step != null || b.step != null
            ? (a.step ?? 1e9) - (b.step ?? 1e9)
            : b.updated_at.localeCompare(a.updated_at),
        ),
    }));
}

export interface DevCounts {
  open: number;
  review: number;
  questions: number;
  waiting: number;
  done: number;
}

export function devCounts(tickets: readonly DevTicket[]): DevCounts {
  const counts: DevCounts = {
    open: 0,
    review: 0,
    questions: 0,
    waiting: 0,
    done: 0,
  };
  for (const ticket of tickets) {
    if (isOpenStatus(ticket.status)) counts.open += 1;
    if (ticket.status === 'Needs review') counts.review += 1;
    if (ticket.status === 'Done') counts.done += 1;
    if (ticket.status !== 'Done' && questionsForCooper(ticket) > 0) {
      counts.questions += 1;
    }
    counts.waiting += waitingFollowUps(ticket);
  }
  return counts;
}

/** One line of a ticket's text: `## ` a heading, `### ` a step, `- ` a
 * bullet, anything else a paragraph. Plain text, never markup. */
export type DevTextBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'step'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] };

export function parseTicketText(text: string): DevTextBlock[] {
  const blocks: DevTextBlock[] = [];
  let list: string[] | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    if (line.startsWith('- ')) {
      if (!list) {
        list = [];
        blocks.push({ kind: 'list', items: list });
      }
      list.push(line.slice(2));
      continue;
    }
    list = null;
    if (!line.trim()) continue;
    if (line.startsWith('### ')) {
      blocks.push({ kind: 'step', text: line.slice(4) });
    } else if (line.startsWith('## ')) {
      blocks.push({ kind: 'heading', text: line.slice(3) });
    } else {
      blocks.push({ kind: 'paragraph', text: line });
    }
  }
  return blocks;
}

/** A follow-up added on the page before the server answers. */
export function withCooperFollowUp(
  ticket: DevTicket,
  text: string,
  at: string,
): DevTicket {
  return {
    ...ticket,
    follow_ups: [
      ...ticket.follow_ups,
      { text, by: 'Cooper', at, answered: false },
    ],
    status:
      ticket.status === 'Done' || ticket.status === 'Needs review'
        ? 'Requested'
        : ticket.status,
    updated_at: at,
  };
}

/** The follow-ups as stored: anything malformed is dropped. */
export function readFollowUps(value: unknown): DevFollowUp[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): DevFollowUp[] => {
    if (!item || typeof item !== 'object') return [];
    const f = item as Record<string, unknown>;
    if (typeof f.text !== 'string') return [];
    return [
      {
        text: f.text,
        by: f.by === 'Cooper' ? 'Cooper' : 'Claude',
        at: typeof f.at === 'string' ? f.at : '',
        answered: f.answered === true,
      },
    ];
  });
}
