'use server';

import { adminAction } from '@kit/admin/utils/admin-action';
import { enhanceAction } from '@kit/next/actions';
import { getLogger } from '@kit/shared/logger';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import {
  type ResearchPracticeOption,
  type ResearchRunDetail,
  likePattern,
  readMode,
  readStatus,
  researchFunctionUrl,
} from '../research';
import {
  PracticeSearchSchema,
  ResearchRunIdSchema,
  StartResearchSchema,
} from '../research.schema';

export type StartResearchResult =
  | { ok: true; runId: string; practiceName: string }
  | { ok: false; error: string };

export type ResearchRunResult =
  { ok: true; run: ResearchRunDetail } | { ok: false; error: string };

export type PracticeSearchResult =
  | { ok: true; practices: ResearchPracticeOption[] }
  | { ok: false; error: string };

/** The edge function answers 202 at once and researches in the
 * background, so a slow answer means it is not there. */
const START_TIMEOUT_MS = 20_000;

interface FunctionReply {
  error?: string;
  queued?: { run_id: string; name: string }[];
}

async function readReply(response: Response): Promise<FunctionReply> {
  try {
    return (await response.json()) as FunctionReply;
  } catch {
    return {};
  }
}

/**
 * Starts research on one practice (/admin/research, Run Research). Inside
 * `adminAction` (an active super admin, else 404). It calls the
 * research-practice edge function from the server with the
 * `x-research-key` header: the key (`RESEARCH_SECRET`, server only, never
 * NEXT_PUBLIC) stays on the server, and the function writes the run and
 * the practice with its own service role.
 */
export const startResearchAction = adminAction(
  enhanceAction(
    async ({ practiceId, slug, mode }, user): Promise<StartResearchResult> => {
      const secret = process.env.RESEARCH_SECRET;
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!secret) {
        return {
          ok: false,
          error:
            'RESEARCH_SECRET is not set for the app. Add it to web/.env.local (the value of RESEARCH_SECRET in supabase/functions/.env), then restart the dev server.',
        };
      }
      if (!supabaseUrl) {
        return { ok: false, error: 'NEXT_PUBLIC_SUPABASE_URL is not set.' };
      }

      // One run per practice at a time: a second would pay for the same
      // research twice. The database answers who may ask (super admins).
      const { data: recent, error: recentError } =
        await getSupabaseServerClient().rpc('admin_research_runs', {
          p_limit: 100,
        });
      if (recentError) return { ok: false, error: recentError.message };
      const busy = (recent ?? []).find(
        (run) =>
          run.status === 'running' &&
          (practiceId
            ? run.practice_id === practiceId
            : run.practice_slug === slug),
      );
      if (busy) {
        return {
          ok: false,
          error: `${busy.practice_name} is already being researched.`,
        };
      }

      const url = researchFunctionUrl(supabaseUrl);
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-research-key': secret,
          },
          body: JSON.stringify({
            ...(practiceId ? { id: practiceId } : { slug }),
            mode,
            max: 1,
          }),
          cache: 'no-store',
          signal: AbortSignal.timeout(START_TIMEOUT_MS),
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        return {
          ok: false,
          error: `The research function did not answer at ${url} (${reason}). Check that the Supabase stack is running.`,
        };
      }

      const reply = await readReply(response);
      if (response.status === 401) {
        return {
          ok: false,
          error:
            'The research function refused the key. RESEARCH_SECRET in web/.env.local must match RESEARCH_SECRET in supabase/functions/.env.',
        };
      }
      if (response.status === 404) {
        return { ok: false, error: 'No practice matches that pick.' };
      }
      const queued = reply.queued?.[0];
      if (response.status !== 202 || !queued) {
        return {
          ok: false,
          error:
            reply.error ??
            `The research function answered ${response.status} without starting a run.`,
        };
      }

      const logger = await getLogger();
      logger.info(
        {
          name: 'admin-audit',
          action: 'research-start',
          adminId: user.id,
          targetId: queued.run_id,
          mode,
        },
        'Research started',
      );
      return { ok: true, runId: queued.run_id, practiceName: queued.name };
    },
    { schema: StartResearchSchema },
  ),
);

/** One run in full for the run dialog: notes, extracted JSON, tokens. */
export const loadResearchRunAction = adminAction(
  enhanceAction(
    async ({ id }): Promise<ResearchRunResult> => {
      const { data, error } = await getSupabaseServerClient().rpc(
        'admin_research_run',
        { p_id: id },
      );
      if (error) return { ok: false, error: error.message };
      const row = data?.[0];
      if (!row) return { ok: false, error: 'That run no longer exists.' };
      return {
        ok: true,
        run: {
          ...row,
          mode: readMode(row.mode),
          status: readStatus(row.status),
          updated_fields: row.updated_fields ?? [],
        },
      };
    },
    { schema: ResearchRunIdSchema },
  ),
);

/**
 * The Run Research picker's search: practices by name, through the public
 * read every visitor has (practices_read). An empty search lists the
 * first practices by name.
 */
export const searchResearchPracticesAction = adminAction(
  enhanceAction(
    async ({ query }): Promise<PracticeSearchResult> => {
      let request = getSupabaseServerClient()
        .from('practices')
        .select('id, name, slug, city, state')
        .order('name')
        .limit(20);
      if (query) request = request.ilike('name', likePattern(query));
      const { data, error } = await request;
      if (error) return { ok: false, error: error.message };
      return { ok: true, practices: data ?? [] };
    },
    { schema: PracticeSearchSchema },
  ),
);
