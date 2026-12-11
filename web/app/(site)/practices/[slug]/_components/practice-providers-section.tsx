import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import { formatNumber, titleCase } from '~/lib/format';

import { SectionCard, SectionEmpty } from '../../../_components/section-card';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/** The practice's providers: name, credentials and role. */
export function PracticeProvidersSection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  const providers = practice.practice_providers ?? [];

  return (
    <SectionCard
      title={
        <Trans
          i18nKey={'practice:providers.title'}
          values={{ count: formatNumber(providers.length) }}
        />
      }
    >
      {providers.length === 0 ? (
        <SectionEmpty>
          <Trans i18nKey={'practice:providers.empty'} />
        </SectionEmpty>
      ) : (
        <ul className={'flex flex-col divide-y'}>
          {providers.map((entry, index) => (
            <li
              key={entry.provider?.id ?? index}
              className={'flex items-center justify-between gap-4 py-2'}
            >
              <span className={'text-sm font-medium'}>
                {entry.provider?.full_name ?? (
                  <Trans i18nKey={'practice:providers.unknown'} />
                )}

                {entry.provider?.credentials ? (
                  <span className={'text-muted-foreground font-normal'}>
                    {' '}
                    {entry.provider.credentials}
                  </span>
                ) : null}
              </span>

              <Badge variant={'neutral'} className={'shrink-0'}>
                {entry.role ? (
                  titleCase(entry.role)
                ) : (
                  <Trans i18nKey={'practice:providers.defaultRole'} />
                )}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
