import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Unit tests for pure modules under app/, components/, lib/ and kit/ (parsers, mappers,
 * helpers). Route handlers, server components and anything that touches
 * Supabase are out of scope here.
 */
const root = path.dirname(fileURLToPath(import.meta.url));

// The `@kit/*` aliases live in tsconfig.json (the folded-in Makerkit code
// under kit/); vitest reads the same map so tests resolve them as Next does.
const tsconfig = JSON.parse(
  readFileSync(path.resolve(root, 'tsconfig.json'), 'utf8'),
) as { compilerOptions: { paths: Record<string, string[]> } };

const kitAliases = Object.entries(tsconfig.compilerOptions.paths)
  .filter(([key]) => key.startsWith('@kit/'))
  .map(([key, [target]]) => {
    const escaped = key.replace(/[/.-]/g, '\\$&');
    const wildcard = key.endsWith('*');
    return {
      find: new RegExp(
        `^${wildcard ? escaped.slice(0, -1) + '(.+)' : escaped}$`,
      ),
      replacement: path.resolve(root, target!.replace('*', '$1')),
    };
  });

export default defineConfig({
  // The automatic JSX runtime, as Next compiles it (Vite 8 transforms with
  // oxc, not esbuild): a module that builds JSX at load imports without
  // React in scope when a pure test pulls it in.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    include: [
      'app/**/*.test.ts',
      'components/**/*.test.ts',
      'lib/**/*.test.ts',
      'kit/**/*.test.ts',
    ],
    environment: 'node',
    globals: true,
  },
  resolve: {
    alias: [
      ...kitAliases,
      // `import 'server-only'` is a build-time guard; a no-op in tests.
      {
        find: 'server-only',
        replacement: path.resolve(root, 'test/server-only-stub.ts'),
      },
      { find: /^~\/lib\//, replacement: `${path.resolve(root, 'lib')}/` },
      {
        find: /^~\/components\//,
        replacement: `${path.resolve(root, 'components')}/`,
      },
      {
        find: /^~\/config\//,
        replacement: `${path.resolve(root, 'config')}/`,
      },
      { find: /^~\//, replacement: `${path.resolve(root, 'app')}/` },
    ],
  },
});
