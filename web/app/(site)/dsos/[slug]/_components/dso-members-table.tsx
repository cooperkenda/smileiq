import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import { formatVerified } from '~/lib/format';

import { OwnershipLabel } from '../../../_components/ownership-label';
import { EmptyValue } from '../../../_components/provenance';
import {
  SiteTable,
  SiteTableCell,
  SiteTableHead,
  SiteTableRow,
} from '../../../_components/site-table';
import { TextLink } from '../../../_components/text-link';
import type { DsoMember } from '../_lib/server/dso-profile.loader';

/** A DSO's member practices, each linking to its profile. */
export function DsoMembersTable({ members }: { members: DsoMember[] }) {
  return (
    <SiteTable
      head={
        <>
          <SiteTableHead>
            <Trans i18nKey={'dsos:members.practice'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'dsos:members.city'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'dsos:members.province'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'dsos:members.ownership'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'dsos:members.lastVerified'} />
          </SiteTableHead>
        </>
      }
    >
      {members.map((member) => (
        <SiteTableRow key={member.id} data-test={'dso-member-row'}>
          <SiteTableCell className={'min-w-48 font-medium'}>
            {member.slug ? (
              <TextLink
                href={`/practices/${member.slug}`}
                className={'text-foreground'}
              >
                {member.name}
              </TextLink>
            ) : (
              member.name
            )}
          </SiteTableCell>
          <SiteTableCell className={'whitespace-nowrap'}>
            {member.city ?? <EmptyValue />}
          </SiteTableCell>
          <SiteTableCell>{member.state ?? <EmptyValue />}</SiteTableCell>
          <SiteTableCell>
            <Badge variant={'neutral'}>
              <OwnershipLabel type={member.ownership_type} />
            </Badge>
          </SiteTableCell>
          <SiteTableCell
            className={'text-muted-foreground whitespace-nowrap tabular-nums'}
          >
            {formatVerified(member.last_verified_at)}
          </SiteTableCell>
        </SiteTableRow>
      ))}
    </SiteTable>
  );
}
