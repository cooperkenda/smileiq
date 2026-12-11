import { z } from 'zod';

const PathsSchema = z.object({
  auth: z.object({
    signIn: z.string().min(1),
  }),
  app: z.object({
    home: z.string().min(1),
    admin: z.string().min(1),
    adminDevTracker: z.string().min(1),
    adminResearch: z.string().min(1),
  }),
});

/**
 * Every route is public except the super admin area (`/admin/*`), which
 * `proxy.ts` opens only to a signed-in super admin. Sign-in is email and
 * password at `auth.signIn`; there is no sign-up page.
 */
const pathsConfig = PathsSchema.parse({
  auth: {
    signIn: '/auth/sign-in',
  },
  app: {
    home: '/',
    // The super admin area; `/admin` itself opens the Dev Tracker.
    admin: '/admin',
    adminDevTracker: '/admin/dev-tracker',
    adminResearch: '/admin/research',
  },
} satisfies z.infer<typeof PathsSchema>);

export default pathsConfig;
