import { Toaster } from '@kit/ui/sonner';
import { cn } from '@kit/ui/utils';

import { RootProviders } from '~/components/root-providers';
import { getFontsClassName } from '~/lib/fonts';
import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { generateRootMetadata } from '~/lib/root-metadata';

import '../styles/globals.css';

export const generateMetadata = () => {
  return generateRootMetadata();
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const i18n = await createI18nServerInstance();

  const className = getRootClassName();
  const language = i18n.language;

  return (
    <html lang={language} className={className}>
      <body>
        <RootProviders lang={language}>{children}</RootProviders>

        <Toaster richColors={true} position="bottom-right" />
      </body>
    </html>
  );
}

function getRootClassName() {
  const fontsClassName = getFontsClassName();

  return cn(
    'bg-background min-h-screen antialiased md:overscroll-y-none',
    fontsClassName,
  );
}
