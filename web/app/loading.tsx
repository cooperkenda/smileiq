import { GlobalLoader } from '@kit/ui/global-loader';

/**
 * The root fallback sits above every area (the public site, sign-in, the
 * admin area), so it cannot mirror any one page: it only switches on the
 * thin top progress bar. Each route's own `loading.tsx` draws that page's
 * skeleton.
 */
export default function Loading() {
  return <GlobalLoader displaySpinner={false} />;
}
