import { AppLogo } from '~/components/app-logo';
import { CenteredCardShell } from '~/components/centered-card-shell';

function AuthLayout({ children }: React.PropsWithChildren) {
  return (
    <CenteredCardShell maxWidth="max-w-[473px]" cardClassName="gap-y-4">
      <div className="mb-1 self-center">
        <AppLogo className="text-2xl" />
      </div>

      {children}
    </CenteredCardShell>
  );
}

export default AuthLayout;
