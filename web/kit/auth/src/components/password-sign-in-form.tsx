'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { Button } from '@kit/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { If } from '@kit/ui/if';
import { Input } from '@kit/ui/input';
import { Spinner } from '@kit/ui/spinner';
import { Trans } from '@kit/ui/trans';

import { PasswordSignInSchema } from '../schemas/password-sign-in.schema';
import { PasswordInput } from './password-input';

export function PasswordSignInForm({
  onSubmit,
  loading = false,
  redirecting = false,
}: {
  onSubmit: (params: z.infer<typeof PasswordSignInSchema>) => unknown;
  loading: boolean;
  redirecting: boolean;
}) {
  const { t } = useTranslation('auth');

  const form = useForm({
    resolver: zodResolver(PasswordSignInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  return (
    <Form {...form}>
      <form
        className={'flex w-full flex-col gap-y-6'}
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <div className={'flex flex-col gap-y-3'}>
          <FormField
            control={form.control}
            name={'email'}
            render={({ field }) => (
              <FormItem className={'gap-y-1.5'}>
                <FormLabel className={'text-sm font-medium'}>
                  <Trans i18nKey={'auth:emailLabel'} />
                </FormLabel>

                <FormControl>
                  <Input
                    data-test={'email-input'}
                    type="email"
                    autoComplete="email"
                    placeholder={t('emailPlaceholder')}
                    {...field}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name={'password'}
            render={({ field }) => (
              <FormItem className={'gap-y-1.5'}>
                <FormLabel className={'text-sm font-medium'}>
                  <Trans i18nKey={'auth:passwordLabel'} />
                </FormLabel>

                <FormControl>
                  <PasswordInput
                    data-test={'password-input'}
                    autoComplete="current-password"
                    {...field}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button
          shape="pill"
          data-test="auth-submit-button"
          className={'h-10 w-full'}
          type="submit"
          disabled={loading || redirecting}
        >
          <If condition={loading || redirecting}>
            <Spinner className={'text-primary-foreground mr-2 h-4 w-4'} />
          </If>

          <If condition={redirecting}>
            <Trans i18nKey={'auth:redirecting'} />
          </If>

          <If condition={loading}>
            <Trans i18nKey={'auth:signingIn'} />
          </If>

          <If condition={!redirecting && !loading}>
            <Trans i18nKey={'auth:signIn'} />
          </If>
        </Button>
      </form>
    </Form>
  );
}
