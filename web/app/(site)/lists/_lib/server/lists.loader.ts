import 'server-only';

import { cache } from 'react';

import { redirect } from 'next/navigation';

import { requireUser } from '@kit/supabase/require-user';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

import { isListId } from '../lists.schema';

type OwnershipType = Database['public']['Enums']['ownership_type'];

/** PostgREST hands back at most this many rows a read (config.toml). */
const PAGE_SIZE = 1000;

function client() {
  return getSupabaseServerClient<Database>();
}

/**
 * The signed-in user for a lists page, or a redirect to sign-in that comes
 * back to `next` (a same-site path). Cached per request, so the page and
 * its loaders share one read.
 */
export const requireListsUser = cache(async (next: string) => {
  const result = await requireUser(client(), { next });

  if (result.error) redirect(result.redirectTo);

  return result.data;
});

/** The signed-in user's id, or null for a visitor (never redirects). */
export const getOptionalUserId = cache(async (): Promise<string | null> => {
  const result = await requireUser(client());

  return result.error ? null : result.data.id;
});

export interface ListSummary {
  id: string;
  name: string;
  description: string | null;
  updatedAt: string;
  practiceCount: number;
}

/** The count PostgREST embeds for `list_practices(count)`. */
function embeddedCount(value: { count: number }[] | null | undefined): number {
  return value?.[0]?.count ?? 0;
}

/**
 * The user's lists, most recently changed first, each with its practice
 * count. RLS returns only the caller's own lists.
 */
export const loadMyLists = cache(async (): Promise<ListSummary[]> => {
  const { data, error } = await client()
    .from('lists')
    .select('id, name, description, updated_at, list_practices(count)')
    .order('updated_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((list) => ({
    id: list.id,
    name: list.name,
    description: list.description,
    updatedAt: list.updated_at,
    practiceCount: embeddedCount(list.list_practices),
  }));
});

/** One practice in a list, with everything the page and the export show. */
export interface ListPracticeRow {
  practiceId: string;
  name: string;
  slug: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  domain: string | null;
  ownershipType: OwnershipType;
  dso: string | null;
  dentists: number | null;
  operatories: number | null;
  yearOpened: number | null;
  addedAt: string;
  note: string | null;
}

export interface ListDetail {
  id: string;
  name: string;
  description: string | null;
  updatedAt: string;
  practices: ListPracticeRow[];
}

const LIST_PRACTICE_COLUMNS = `practice_id, note, added_at,
  practice:practices!inner (
    name, slug, address_line1, address_line2, city, state, postal_code,
    phone, email, website, domain, ownership_type, provider_count_dentists,
    operatory_count, opened_year,
    dso:dsos ( name )
  )`;

async function loadListPractices(listId: string): Promise<ListPracticeRow[]> {
  const rows: ListPracticeRow[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client()
      .from('list_practices')
      .select(LIST_PRACTICE_COLUMNS)
      .eq('list_id', listId)
      .order('added_at', { ascending: false })
      .order('practice_id')
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    for (const row of data ?? []) {
      const practice = row.practice;

      rows.push({
        practiceId: row.practice_id,
        name: practice.name,
        slug: practice.slug,
        addressLine1: practice.address_line1,
        addressLine2: practice.address_line2,
        city: practice.city,
        province: practice.state,
        postalCode: practice.postal_code,
        phone: practice.phone,
        email: practice.email,
        website: practice.website,
        domain: practice.domain,
        ownershipType: practice.ownership_type,
        dso: practice.dso?.name ?? null,
        dentists: practice.provider_count_dentists,
        operatories: practice.operatory_count,
        yearOpened: practice.opened_year,
        addedAt: row.added_at,
        note: row.note,
      });
    }

    if ((data?.length ?? 0) < PAGE_SIZE) return rows;
  }
}

/**
 * One of the user's lists with its practices, newest saved first. Null when
 * the id is not a list id, does not exist or is somebody else's list (RLS
 * hides it): the three read the same, so the page never tells them apart.
 */
export const loadList = cache(
  async (id: string): Promise<ListDetail | null> => {
    if (!isListId(id)) return null;

    const { data, error } = await client()
      .from('lists')
      .select('id, name, description, updated_at')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      id: data.id,
      name: data.name,
      description: data.description,
      updatedAt: data.updated_at,
      practices: await loadListPractices(data.id),
    };
  },
);

/**
 * The ids of every practice in any of the signed-in user's lists, each
 * once. An empty array for a visitor: it never redirects or throws for one.
 */
export const loadSavedPracticeIds = cache(async (): Promise<string[]> => {
  const userId = await getOptionalUserId();

  if (!userId) return [];

  const ids = new Set<string>();

  for (let from = 0; ; from += PAGE_SIZE) {
    // RLS keeps the rows to the caller's own lists.
    const { data, error } = await client()
      .from('list_practices')
      .select('practice_id')
      .order('list_id')
      .order('practice_id')
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    for (const row of data ?? []) ids.add(row.practice_id);

    if ((data?.length ?? 0) < PAGE_SIZE) return [...ids];
  }
});
