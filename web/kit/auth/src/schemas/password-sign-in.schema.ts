import { z } from 'zod';

/**
 * Sign-in only checks that an email and a password were typed. Length and
 * complexity rules belong to setting a password, never to entering one.
 */
export const PasswordSignInSchema = z.object({
  email: z
    .string()
    .min(1, { message: 'auth:errors.emailRequired' })
    .email({ message: 'auth:errors.invalidEmail' }),
  password: z
    .string()
    .min(1, { message: 'auth:errors.passwordRequired' })
    .max(99, { message: 'auth:errors.maxPasswordLength' }),
});
