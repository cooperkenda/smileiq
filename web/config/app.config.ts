import { z } from 'zod';

const production = process.env.NODE_ENV === 'production';

const AppConfigSchema = z
  .object({
    name: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? `Please provide the variable NEXT_PUBLIC_PRODUCT_NAME`
            : undefined,
      })
      .describe(`This is the name of the product. Ex. "SmileIQ"`)
      .min(1),
    title: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? `Please provide the variable NEXT_PUBLIC_SITE_TITLE`
            : undefined,
      })
      .describe(`This is the default title tag of the site.`)
      .min(1),
    description: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? `Please provide the variable NEXT_PUBLIC_SITE_DESCRIPTION`
            : undefined,
      })
      .describe(`This is the default description of the site.`),
    url: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? `Please provide the variable NEXT_PUBLIC_SITE_URL`
            : undefined,
      })
      .url({
        message: `You are deploying a production build but have entered a NEXT_PUBLIC_SITE_URL variable using http instead of https. It is very likely that you have set the incorrect URL. The build will now fail to prevent you from from deploying a faulty configuration. Please provide the variable NEXT_PUBLIC_SITE_URL with a valid URL, such as: 'https://example.com'`,
      }),
    locale: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? `Please provide the variable NEXT_PUBLIC_DEFAULT_LOCALE`
            : undefined,
      })
      .describe(`This is the default locale of the site.`)
      .default('en'),
    production: z.boolean(),
  })
  .refine(
    (schema) => {
      const isCI = process.env.NEXT_PUBLIC_CI;

      if (isCI ?? !schema.production) {
        return true;
      }

      return !schema.url.startsWith('http:');
    },
    {
      message: `Please provide a valid HTTPS URL. Set the variable NEXT_PUBLIC_SITE_URL with a valid URL, such as: 'https://example.com'`,
      path: ['url'],
    },
  );

const appConfig = AppConfigSchema.parse({
  name: process.env.NEXT_PUBLIC_PRODUCT_NAME,
  title: process.env.NEXT_PUBLIC_SITE_TITLE,
  description: process.env.NEXT_PUBLIC_SITE_DESCRIPTION,
  url: process.env.NEXT_PUBLIC_SITE_URL,
  locale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE,
  production,
});

export default appConfig;
