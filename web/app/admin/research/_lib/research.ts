/**
 * The Research page's pure logic: run shapes, statuses, the summary row,
 * durations and the edge function's address. No React, no server imports,
 * so the page, its actions and the tests share it.
 */

export const RESEARCH_MODES = ['quick', 'full'] as const;
export type ResearchMode = (typeof RESEARCH_MODES)[number];

/** `stalled` is not stored: `admin_research_runs` reports a run still
 * `running` after 15 minutes that way (31-research-admin.sql). */
export const RESEARCH_STATUSES = [
  'running',
  'succeeded',
  'failed',
  'stalled',
] as const;
export type ResearchStatus = (typeof RESEARCH_STATUSES)[number];

/** One row of `admin_research_runs`. The generated types read every
 * returned column as set; these are the real nullabilities. */
export interface ResearchRun {
  id: string;
  practice_id: string;
  practice_name: string;
  practice_slug: string | null;
  practice_city: string | null;
  practice_state: string | null;
  mode: ResearchMode;
  status: ResearchStatus;
  model: string | null;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  searches_used: number | null;
  updated_fields: string[];
  error: string | null;
}

/** One run in full (`admin_research_run`). */
export interface ResearchRunDetail {
  id: string;
  practice_id: string;
  practice_name: string;
  practice_slug: string | null;
  mode: ResearchMode;
  status: ResearchStatus;
  model: string | null;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  searches_used: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  updated_fields: string[];
  error: string | null;
  research_notes: string | null;
  extracted: unknown;
}

/** A practice the Run Research picker offers. */
export interface ResearchPracticeOption {
  id: string;
  name: string;
  slug: string | null;
  city: string | null;
  state: string | null;
}

/** An unknown stored status reads as failed, never as a raw value. */
export function readStatus(value: string | null | undefined): ResearchStatus {
  return (RESEARCH_STATUSES as readonly string[]).includes(value ?? '')
    ? (value as ResearchStatus)
    : 'failed';
}

export function readMode(value: string | null | undefined): ResearchMode {
  return value === 'quick' ? 'quick' : 'full';
}

export interface ResearchSummary {
  today: number;
  running: number;
  failedToday: number;
}

/**
 * The summary row: runs started since the viewer's local midnight, runs
 * still running (stalled ones are not), and today's failures (stalled
 * counts as failed: it will never finish).
 */
export function researchSummary(
  runs: readonly Pick<ResearchRun, 'status' | 'started_at'>[],
  now: Date,
): ResearchSummary {
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const since = midnight.getTime();

  let today = 0;
  let running = 0;
  let failedToday = 0;
  for (const run of runs) {
    if (run.status === 'running') running += 1;
    const started = Date.parse(run.started_at);
    if (Number.isNaN(started) || started < since) continue;
    today += 1;
    if (run.status === 'failed' || run.status === 'stalled') failedToday += 1;
  }
  return { today, running, failedToday };
}

/** The page polls while any run is still running. */
export function hasRunningRun(
  runs: readonly Pick<ResearchRun, 'status'>[],
): boolean {
  return runs.some((run) => run.status === 'running');
}

/** `45s`, `2m 05s`, `1h 03m`; null for a run with no duration yet. */
export function formatDuration(ms: number | null | undefined): string | null {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return null;
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ${String(seconds % 60).padStart(2, '0')}s`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/**
 * The research-practice edge function's address, from the Supabase URL the
 * app already uses (`NEXT_PUBLIC_SUPABASE_URL`), so a local app calls the
 * local stack and a hosted app its own project.
 */
export function researchFunctionUrl(supabaseUrl: string): string {
  return new URL('/functions/v1/research-practice', supabaseUrl).toString();
}

/** A search typed into the practice picker, safe inside an `ilike` pattern
 * (its own `%`, `_` and `\` match literally). */
export function likePattern(query: string): string {
  return `%${query.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** The first line of an error, cut for a table cell. */
export function errorPreview(
  error: string | null | undefined,
  max = 80,
): string | null {
  const line = error?.trim().split('\n')[0]?.trim();
  if (!line) return null;
  return line.length > max ? `${line.slice(0, max - 3).trimEnd()}...` : line;
}
