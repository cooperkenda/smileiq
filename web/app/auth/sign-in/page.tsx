import { SignInMethodsContainer } from '@kit/auth/sign-in';
import { getSafeRedirectPath } from '@kit/shared/utils';
import { Heading } from '@kit/ui/heading';
import { Trans } from '@kit/ui/trans';

import pathsConfig from '~/config/paths.config';
import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

interface SignInPageProps {
  searchParams: Promise<{
    next?: string | string[];
  }>;
}

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();

  return {
    title: i18n.t('auth:signIn'),
    // One listing for the page, whatever `?next=` a link carried.
    alternates: { canonical: pathsConfig.auth.signIn },
  };
};

/**
 * Email and password sign-in. `?next=` is where to go once signed in: a
 * same-site relative path, or it is dropped for the home page.
 */
async function SignInPage({ searchParams }: SignInPageProps) {
  const { next } = await searchParams;

  const paths = {
    returnPath: getSafeRedirectPath(
      typeof next === 'string' ? next : null,
      pathsConfig.app.home,
    ),
  };

  return (
    <>
      <div className={'flex flex-col gap-y-1'}>
        <Heading level={4} className={'tracking-tight'}>
          <Trans i18nKey={'auth:signInHeading'} />
        </Heading>

        <p className={'text-muted-foreground text-sm font-medium'}>
          <Trans i18nKey={'auth:signInSubheading'} />
        </p>
      </div>

      <SignInMethodsContainer paths={paths} />
    </>
  );
}

export default withI18n(SignInPage);
