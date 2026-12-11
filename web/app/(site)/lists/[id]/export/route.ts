import { type NextRequest, NextResponse } from 'next/server';

import { requireUser } from '@kit/supabase/require-user';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';

import {
  type ListCsvColumn,
  buildListCsv,
  listCsvContentDisposition,
} from '../../_lib/list-csv';
import { loadList } from '../../_lib/server/lists.loader';

/**
 * A list as a CSV download (`list-csv.ts`: UTF-8 with a byte order mark,
 * CRLF rows, no cell that runs as a formula), named after the list. A
 * visitor is sent to sign in with a `next` back to the list's page; a list
 * that is not theirs is a plain 404 whether or not it exists.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await requireUser(getSupabaseServerClient(), {
    next: `/lists/${encodeURIComponent(id)}`,
  });

  if (auth.error) {
    return NextResponse.redirect(new URL(auth.redirectTo, request.url));
  }

  const [list, i18n] = await Promise.all([
    loadList(id),
    createI18nServerInstance(),
  ]);

  if (!list) {
    return new NextResponse('Not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const labels: Record<ListCsvColumn, string> = {
    name: i18n.t('lists:csv.name'),
    address: i18n.t('lists:csv.address'),
    city: i18n.t('lists:csv.city'),
    province: i18n.t('lists:csv.province'),
    postalCode: i18n.t('lists:csv.postalCode'),
    phone: i18n.t('lists:csv.phone'),
    email: i18n.t('lists:csv.email'),
    website: i18n.t('lists:csv.website'),
    ownership: i18n.t('lists:csv.ownership'),
    dso: i18n.t('lists:csv.dso'),
    dentists: i18n.t('lists:csv.dentists'),
    operatories: i18n.t('lists:csv.operatories'),
    yearOpened: i18n.t('lists:csv.yearOpened'),
    dateAdded: i18n.t('lists:csv.dateAdded'),
    note: i18n.t('lists:csv.note'),
  };

  const csv = buildListCsv(
    list.practices.map((practice) => ({
      ...practice,
      ownership: i18n.t(`site:ownershipType.${practice.ownershipType}`),
    })),
    labels,
  );

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': listCsvContentDisposition(list.name),
      'Cache-Control': 'private, no-store',
    },
  });
}
