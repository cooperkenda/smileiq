'use server';

import { adminAction } from '@kit/admin/utils/admin-action';
import { enhanceAction } from '@kit/next/actions';
import { getLogger } from '@kit/shared/logger';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { type DevTicket, readFollowUps } from '../dev-tracker';
import {
  DevTicketCreateSchema,
  DevTicketFollowUpSchema,
  DevTicketStatusSchema,
} from '../dev-tracker.schema';

export type DevTicketResult =
  { ok: true; ticket: DevTicket } | { ok: false; error: string };

type TicketRow = Omit<DevTicket, 'follow_ups'> & { follow_ups: unknown };

function toResult(
  data: TicketRow | null,
  error: { message: string } | null,
): DevTicketResult {
  if (error) return { ok: false, error: error.message };
  if (!data?.id) return { ok: false, error: 'That ticket no longer exists.' };
  return {
    ok: true,
    ticket: { ...data, follow_ups: readFollowUps(data.follow_ups) },
  };
}

async function audit(
  action: string,
  adminId: string,
  targetId: string,
  extra?: Record<string, unknown>,
) {
  const logger = await getLogger();
  logger.info(
    { name: 'admin-audit', action, adminId, targetId, ...extra },
    'Dev Tracker changed',
  );
}

/**
 * A super admin's changes on /admin/dev-tracker. Inside `adminAction` (an
 * active super admin, else 404); the database checks the same again
 * (`kit.require_dev_tracker_owner`) and its refusal is the error shown.
 */
export const setDevTicketStatusAction = adminAction(
  enhanceAction(
    async ({ id, status }, user): Promise<DevTicketResult> => {
      const { data, error } = await getSupabaseServerClient().rpc(
        'admin_dev_ticket_set_status',
        { p_id: id, p_status: status },
      );
      const result = toResult(data, error);
      if (result.ok) await audit('dev-ticket-status', user.id, id, { status });
      return result;
    },
    { schema: DevTicketStatusSchema },
  ),
);

export const addDevTicketFollowUpAction = adminAction(
  enhanceAction(
    async ({ id, text }, user): Promise<DevTicketResult> => {
      const { data, error } = await getSupabaseServerClient().rpc(
        'admin_dev_ticket_follow_up',
        { p_id: id, p_text: text },
      );
      const result = toResult(data, error);
      if (result.ok) await audit('dev-ticket-follow-up', user.id, id);
      return result;
    },
    { schema: DevTicketFollowUpSchema },
  ),
);

export const createDevTicketAction = adminAction(
  enhanceAction(
    async ({ area, title, ask }, user): Promise<DevTicketResult> => {
      const { data, error } = await getSupabaseServerClient().rpc(
        'admin_dev_ticket_create',
        { p_area: area, p_title: title, p_ask: ask },
      );
      const result = toResult(data, error);
      if (result.ok) {
        await audit('dev-ticket-create', user.id, result.ticket.id);
      }
      return result;
    },
    { schema: DevTicketCreateSchema },
  ),
);
