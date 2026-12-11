import { GlobalLoader } from '@kit/ui/global-loader';

import { GenericAuthCardSkeleton } from './_components/auth-skeletons';

export default function AuthLoading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />
      <GenericAuthCardSkeleton />
    </>
  );
}
