import { GlobalLoader } from '@kit/ui/global-loader';

// `/admin` only redirects to the Dev Tracker: the thin top bar alone.
export default function Loading() {
  return <GlobalLoader displaySpinner={false} />;
}
