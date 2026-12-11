'use client';

import { useCallback } from 'react';

import { useRouter } from 'next/navigation';

import { PasswordSignInContainer } from './password-sign-in-container';

/**
 * The sign-in methods on offer. Email and password is the only one; the
 * host passes the path to open once signed in (already checked to be a
 * same-site relative path).
 */
export function SignInMethodsContainer(props: {
  paths: {
    returnPath: string;
  };
}) {
  const router = useRouter();

  const onSignIn = useCallback(() => {
    router.replace(props.paths.returnPath || '/');
  }, [props.paths.returnPath, router]);

  return <PasswordSignInContainer onSignIn={onSignIn} />;
}
