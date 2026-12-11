import { z } from 'zod';

type LanguagePriority = 'user' | 'application';

const FeatureFlagsSchema = z.object({
  languagePriority: z
    .enum(['user', 'application'], {
      error: (issue) =>
        issue.input === undefined
          ? 'Provide the variable NEXT_PUBLIC_LANGUAGE_PRIORITY'
          : undefined,
    })
    .describe(
      `If set to user, use the user's preferred language. If set to application, use the application's default language.`,
    )
    .default('application'),
  enableVersionUpdater: z
    .boolean({
      error: (issue) =>
        issue.input === undefined
          ? 'Provide the variable NEXT_PUBLIC_ENABLE_VERSION_UPDATER'
          : undefined,
    })
    .describe('Enable version updater'),
});

const featuresFlagConfig = FeatureFlagsSchema.parse({
  languagePriority: process.env
    .NEXT_PUBLIC_LANGUAGE_PRIORITY as LanguagePriority,
  enableVersionUpdater: getBoolean(
    process.env.NEXT_PUBLIC_ENABLE_VERSION_UPDATER,
    false,
  ),
} satisfies z.infer<typeof FeatureFlagsSchema>);

export default featuresFlagConfig;

function getBoolean(value: unknown, defaultValue: boolean) {
  if (typeof value === 'string') {
    return value === 'true';
  }

  return defaultValue;
}
