import Link from 'next/link';

import { cn } from '@kit/ui/utils';

import appConfig from '~/config/app.config';
import pathsConfig from '~/config/paths.config';

/**
 * The product's wordmark, linking home. Text only until there is a logo.
 */
export function AppLogo({ className }: { className?: string }) {
  return (
    <Link
      href={pathsConfig.app.home}
      className={cn(
        'font-heading text-primary text-lg font-semibold tracking-tight',
        className,
      )}
    >
      {appConfig.name}
    </Link>
  );
}
