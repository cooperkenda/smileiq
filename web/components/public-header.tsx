import { AppLogo } from '~/components/app-logo';

/**
 * The header of the pages that stand outside any layout (the root error
 * page): the wordmark alone, the same height as the public site's header
 * (`app/(site)/_components/site-header.tsx`) so nothing jumps between them.
 */
export function PublicHeader() {
  return (
    <header className={'bg-background border-b'}>
      <div className={'container flex h-(--site-header-h) items-center'}>
        <AppLogo />
      </div>
    </header>
  );
}
