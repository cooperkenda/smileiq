'use client';

import { useCallback } from 'react';

import type { z } from 'zod';

import { useSignInWithEmailPassword } from '@kit/supabase/hooks/use-sign-in-with-email-password';

import type { PasswordSignInSchema } from '../schemas/password-sign-in.schema';
import { AuthErrorAlert } from './auth-error-alert';
import { PasswordSignInForm } from './password-sign-in-form';

/**
 * Email and password sign-in: the form, the rejection as an alert above it
 * (Supabase's own message, mapped through `auth:errors.*`), and the hand-off
 * to the host once the session is set.
 */
export function PasswordSignInContainer({
  onSignIn,
}: {
  onSignIn?: (userId?: string) => unknown;
}) {
  const signInMutation = useSignInWithEmailPassword();

  const isLoading = signInMutation.isPending;
  const isRedirecting = signInMutation.isSuccess;

  const onSubmit = useCallback(
    async (credentials: z.infer<typeof PasswordSignInSchema>) => {
      try {
        const data = await signInMutation.mutateAsync(credentials);

        if (onSignIn) {
          onSignIn(data?.user?.id);
        }
      } catch {
        // The rejection is signInMutation.error and shows through the alert.
      }
    },
    [onSignIn, signInMutation],
  );

  return (
    <>
      <AuthErrorAlert error={signInMutation.error} />

      <PasswordSignInForm
        onSubmit={onSubmit}
        loading={isLoading}
        redirecting={isRedirecting}
      />
    </>
  );
}
