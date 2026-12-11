'use client';

import { useMemo } from 'react';

import { I18nProvider } from '@kit/i18n/provider';
import { MonitoringProvider } from '@kit/monitoring/components';
import { If } from '@kit/ui/if';
import { TopLoadingBarHost } from '@kit/ui/top-loading-bar';
import { VersionUpdater } from '@kit/ui/version-updater';

import { AuthProvider } from '~/components/auth-provider';
import featuresFlagConfig from '~/config/feature-flags.config';
import { i18nResolver } from '~/lib/i18n/i18n.resolver';
import { getI18nSettings } from '~/lib/i18n/i18n.settings';

import { ReactQueryProvider } from './react-query-provider';

type RootProvidersProps = React.PropsWithChildren<{
  // The language to use for the app (optional)
  lang?: string;
}>;

export function RootProviders({ lang, children }: RootProvidersProps) {
  const i18nSettings = useMemo(() => getI18nSettings(lang), [lang]);

  return (
    <MonitoringProvider>
      <ReactQueryProvider>
        <I18nProvider settings={i18nSettings} resolver={i18nResolver}>
          {/* Light only: no theme provider, no dark mode, nothing reads a
              saved theme. */}
          <AuthProvider>{children}</AuthProvider>

          {/* The one top progress bar; each route's loading.tsx only
              switches it on (top-loading-bar-indicator.tsx). */}
          <TopLoadingBarHost />

          <If condition={featuresFlagConfig.enableVersionUpdater}>
            <VersionUpdater />
          </If>
        </I18nProvider>
      </ReactQueryProvider>
    </MonitoringProvider>
  );
}
