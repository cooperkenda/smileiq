'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { enhanceAction } from '@kit/next/actions';
import { requireUser } from '@kit/supabase/require-user';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

import {
  type AddPracticesResult,
  AddPracticesToListSchema,
  type AddedCounts,
  type CreateListResult,
  CreateListSchema,
  DeleteListSchema,
  type ListActionFailure,
  type ListActionResult,
  type ListReference,
  ListsForPracticeSchema,
  RemovePracticeFromListSchema,
  type RemovePracticeResult,
  type SaveToListState,
  type UpdateListResult,
  UpdateListSchema,
} from '../lists.schema';
import { uniqueIds } from '../save-to-list';

/** Postgres error codes the lists can raise. */
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/**
 * The list a one click save lands in when the user has no list yet. Plain
 * English: the server has no reader's language to name it in.
 */
const QUICK_SAVE_LIST_NAME = 'Saved leads';

const LISTS_PATH = '/lists';

type DatabaseError = { code?: string; message: string };

function client() {
  return getSupabaseServerClient<Database>();
}

function failure(
  code: ListActionFailure['error']['code'],
  message: string,
  field?: 'name',
): ListActionFailure {
  return { ok: false, error: { code, message, ...(field ? { field } : {}) } };
}

const listNotFound = () =>
  failure('list-not-found', 'lists:errors.listNotFound');

/** A database refusal as the result the UI shows. */
function databaseFailure(error: DatabaseError): ListActionFailure {
  if (error.code === UNIQUE_VIOLATION) {
    return failure('duplicate-name', 'lists:errors.duplicateName', 'name');
  }

  if (error.code === FOREIGN_KEY_VIOLATION) {
    return failure('practice-not-found', 'lists:errors.practiceNotFound');
  }

  return failure('failed', error.message || 'lists:errors.failed');
}

function revalidateList(listId?: string) {
  revalidatePath(LISTS_PATH);
  if (listId) revalidatePath(`${LISTS_PATH}/${listId}`);
}

/** One of the caller's lists by id, or null (absent or somebody else's). */
async function findList(id: string): Promise<ListReference | null> {
  const { data, error } = await client()
    .from('lists')
    .select('id, name')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

/** Marks a list as changed, so `/lists` orders and dates it right. */
async function touchList(id: string) {
  await client()
    .from('lists')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', id);
}

/**
 * Puts practices in a list the caller owns. Duplicates are skipped by the
 * database (`on conflict do nothing`), so a repeat call adds nothing and two
 * calls racing never fail; the rows that came back are the ones added.
 */
async function insertPractices(
  listId: string,
  practiceIds: readonly string[],
): Promise<AddedCounts | ListActionFailure> {
  const ids = uniqueIds(practiceIds);

  if (ids.length === 0) return { added: 0, alreadyInList: 0 };

  const { data, error } = await client()
    .from('list_practices')
    .upsert(
      ids.map((practiceId) => ({ list_id: listId, practice_id: practiceId })),
      { onConflict: 'list_id,practice_id', ignoreDuplicates: true },
    )
    .select('practice_id');

  if (error) return databaseFailure(error);

  const added = data?.length ?? 0;

  if (added > 0) await touchList(listId);

  return { added, alreadyInList: ids.length - added };
}

function isFailure(
  value: AddedCounts | ListActionFailure,
): value is ListActionFailure {
  return 'ok' in value;
}

/** A new list, optionally with its first practices in it. */
export const createListAction = enhanceAction(
  async ({ name, description, practiceIds }): Promise<CreateListResult> => {
    const { data, error } = await client()
      .from('lists')
      .insert({ name, description: description || null })
      .select('id, name')
      .single();

    if (error) return databaseFailure(error);

    const counts = await insertPractices(data.id, practiceIds ?? []);

    revalidateList(data.id);

    if (isFailure(counts)) return counts;

    return { ok: true, list: data, ...counts };
  },
  { schema: CreateListSchema },
);

/** A new name or description for one of the user's lists. */
export const updateListAction = enhanceAction(
  async ({ id, name, description }): Promise<UpdateListResult> => {
    const { data, error } = await client()
      .from('lists')
      .update({ name, description: description || null })
      .eq('id', id)
      .select('id, name')
      .maybeSingle();

    if (error) return databaseFailure(error);
    if (!data) return listNotFound();

    revalidateList(id);

    return { ok: true, list: data };
  },
  { schema: UpdateListSchema },
);

/**
 * Deletes one of the user's lists and its rows. Only `/lists` is
 * revalidated: the deleted list's own page is left for the caller to leave.
 */
export const deleteListAction = enhanceAction(
  async ({ id }): Promise<ListActionResult> => {
    const { data, error } = await client()
      .from('lists')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) return databaseFailure(error);
    if (!data?.length) return listNotFound();

    revalidatePath(LISTS_PATH);

    return { ok: true };
  },
  { schema: DeleteListSchema },
);

/** Practices into a list, at most 500 a call; repeats are counted, not added. */
export const addPracticesToListAction = enhanceAction(
  async ({ listId, practiceIds }): Promise<AddPracticesResult> => {
    const list = await findList(listId);

    if (!list) return listNotFound();

    const counts = await insertPractices(list.id, practiceIds);

    if (isFailure(counts)) return counts;

    revalidateList(list.id);

    return { ok: true, list, ...counts };
  },
  { schema: AddPracticesToListSchema },
);

/** One practice out of a list. Removing one that is not there is no error. */
export const removePracticeFromListAction = enhanceAction(
  async ({ listId, practiceId }): Promise<RemovePracticeResult> => {
    const list = await findList(listId);

    if (!list) return listNotFound();

    const { data, error } = await client()
      .from('list_practices')
      .delete()
      .eq('list_id', list.id)
      .eq('practice_id', practiceId)
      .select('practice_id');

    if (error) return databaseFailure(error);

    const removed = (data?.length ?? 0) > 0;

    if (removed) await touchList(list.id);

    revalidateList(list.id);

    return { ok: true, removed };
  },
  { schema: RemovePracticeFromListSchema },
);

async function signedInUserId(): Promise<string | null> {
  const result = await requireUser(client());

  return result.error ? null : result.data.id;
}

/**
 * The save buttons' read: the user's lists by name, each with its count and
 * whether it holds `practiceId`. A visitor gets `signedIn: false`, never a
 * redirect, so the button can explain that saving needs an account.
 */
export const loadSaveToListStateAction = enhanceAction(
  async ({ practiceId }): Promise<SaveToListState> => {
    if (!(await signedInUserId())) return { signedIn: false };

    const [lists, memberships] = await Promise.all([
      client()
        .from('lists')
        .select('id, name, list_practices(count)')
        .order('name'),
      practiceId
        ? client()
            .from('list_practices')
            .select('list_id')
            .eq('practice_id', practiceId)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (lists.error) throw lists.error;
    if (memberships.error) throw memberships.error;

    const holding = new Set((memberships.data ?? []).map((row) => row.list_id));

    return {
      signedIn: true,
      lists: (lists.data ?? []).map((list) => ({
        id: list.id,
        name: list.name,
        practiceCount: list.list_practices[0]?.count ?? 0,
        containsPractice: holding.has(list.id),
      })),
    };
  },
  { schema: ListsForPracticeSchema, auth: false },
);

export type QuickSaveResult =
  | { ok: true; listId: string; listName: string; alreadySaved: boolean }
  | { ok: false; reason: 'signed_out' | 'error' };

// Loose on purpose: a schema failure throws in `enhanceAction`, and this
// action answers every caller with a result. The id is checked below.
const QuickSaveSchema = z.object({ practiceId: z.string() });

/**
 * The list a one click save goes to: the list the user last added a
 * practice to, else their most recently changed list, else a new
 * `Saved leads` list.
 */
async function defaultList(): Promise<ListReference | null> {
  const lastAdded = await client()
    .from('list_practices')
    .select('list:lists!inner ( id, name )')
    .order('added_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastAdded.error) throw lastAdded.error;
  if (lastAdded.data) return lastAdded.data.list;

  const lastUpdated = await client()
    .from('lists')
    .select('id, name')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastUpdated.error) throw lastUpdated.error;
  if (lastUpdated.data) return lastUpdated.data;

  const created = await client()
    .from('lists')
    .insert({ name: QUICK_SAVE_LIST_NAME })
    .select('id, name')
    .single();

  if (!created.error) return created.data;

  // A second click raced this one and made the list first: use it.
  if (created.error.code === UNIQUE_VIOLATION) {
    const existing = await client()
      .from('lists')
      .select('id, name')
      .ilike('name', QUICK_SAVE_LIST_NAME)
      .maybeSingle();

    if (existing.error) throw existing.error;

    return existing.data;
  }

  throw created.error;
}

/**
 * One click save (a map pin): the practice into the user's default list
 * (`defaultList`). Saving one already there is no error (`alreadySaved`). A
 * visitor gets `signed_out`, never a redirect or a throw; anything else
 * that goes wrong is `error`.
 */
export const quickSavePractice = enhanceAction(
  async ({ practiceId }): Promise<QuickSaveResult> => {
    if (!(await signedInUserId())) return { ok: false, reason: 'signed_out' };
    if (!z.guid().safeParse(practiceId).success) {
      return { ok: false, reason: 'error' };
    }

    try {
      const list = await defaultList();

      if (!list) return { ok: false, reason: 'error' };

      const counts = await insertPractices(list.id, [practiceId]);

      if (isFailure(counts)) return { ok: false, reason: 'error' };

      revalidateList(list.id);

      return {
        ok: true,
        listId: list.id,
        listName: list.name,
        alreadySaved: counts.added === 0,
      };
    } catch {
      return { ok: false, reason: 'error' };
    }
  },
  { schema: QuickSaveSchema, auth: false },
);
