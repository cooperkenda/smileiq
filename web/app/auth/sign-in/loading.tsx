import { GlobalLoader } from '@kit/ui/global-loader';

import { SignInCardSkeleton } from '../_components/auth-skeletons';

export default function SignInLoading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />
      <SignInCardSkeleton />
    </>
  );
}
