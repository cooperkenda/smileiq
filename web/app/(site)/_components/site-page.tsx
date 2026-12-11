import { cn } from '@kit/ui/utils';

/**
 * A public page's own container: the site layout's `main` has no width or
 * padding (a full-bleed page such as a map fills it), so a regular page
 * wraps its content in this.
 */
export function SitePage({
  className,
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={cn(
        'container flex flex-1 flex-col gap-6 py-6 lg:py-8',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The static title block of a page: paints before any data arrives. */
export function SitePageTitle({
  title,
  description,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header className={'flex flex-col gap-2'}>
      <h1 className={SITE_PAGE_TITLE_CLASS}>{title}</h1>

      {description ? (
        <p className={'text-muted-foreground max-w-2xl'}>{description}</p>
      ) : null}
    </header>
  );
}

/** The page title recipe, for a title drawn outside `SitePageTitle`. */
export const SITE_PAGE_TITLE_CLASS =
  'font-heading text-2xl font-bold tracking-tight sm:text-3xl';
