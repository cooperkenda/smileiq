'use client';

import { useCaptureException } from '@kit/monitoring/hooks';

import { ErrorPageContent } from '~/components/error-page-content';
import { PublicHeader } from '~/components/public-header';

const ErrorPage = ({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) => {
  useCaptureException(error);

  return (
    <div className={'flex h-screen flex-1 flex-col'}>
      <PublicHeader />

      <ErrorPageContent
        statusCode={'common:errorPageHeading'}
        heading={'common:genericError'}
        subtitle={'common:genericErrorSubHeading'}
        backLabel={'common:goBack'}
        reset={reset}
      />
    </div>
  );
};

export default ErrorPage;
