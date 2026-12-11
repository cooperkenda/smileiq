import withBundleAnalyzer from '@next/bundle-analyzer';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Default ON so production always gets auto-memoization; set
// ENABLE_REACT_COMPILER=false to opt out (e.g. when bisecting a compiler bug).
const ENABLE_REACT_COMPILER = process.env.ENABLE_REACT_COMPILER !== 'false';

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: getImagesConfig(),
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  serverExternalPackages: [],
  turbopack: {
    // This folder is its own project (own package.json and lockfile). Named
    // so Next never picks a parent folder's lockfile as the root.
    root: import.meta.dirname,
    resolveExtensions: ['.ts', '.tsx', '.js', '.jsx'],
  },
  devIndicators:
    process.env.NEXT_PUBLIC_CI === 'true'
      ? false
      : {
          position: 'bottom-right',
        },
  reactCompiler: ENABLE_REACT_COMPILER,
  experimental: {
    turbopackFileSystemCacheForDev: true,
    optimizePackageImports: [
      'recharts',
      'lucide-react',
      '@radix-ui/react-icons',
      // Hugeicons barrels re-export thousands of icons; without this the
      // bundler has to tree-shake the full barrel on every import site.
      '@hugeicons/react',
      '@hugeicons-pro/core-stroke-standard',
      '@hugeicons-pro/core-stroke-rounded',
      '@hugeicons-pro/core-twotone-rounded',
      '@hugeicons-pro/core-solid-standard',
      '@tanstack/react-table',
      '@tanstack/react-query',
    ],
  },
  /** We already do linting and typechecking as separate tasks in CI */
  typescript: { ignoreBuildErrors: true },
};

export default withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})(config);

/** @returns {import('next').NextConfig['images']} */
function getImagesConfig() {
  const remotePatterns = [];

  if (SUPABASE_URL) {
    const hostname = new URL(SUPABASE_URL).hostname;

    remotePatterns.push({
      protocol: 'https',
      hostname,
    });
  }

  if (IS_PRODUCTION) {
    return {
      remotePatterns,
    };
  }

  remotePatterns.push(
    ...[
      {
        protocol: 'http',
        hostname: '127.0.0.1',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  );

  return {
    remotePatterns,
    // Local Supabase storage (http://127.0.0.1:54321) is a loopback IP, which
    // the optimizer refuses by default; without this every locally uploaded
    // image 400s with '"url" parameter is not allowed'.
    dangerouslyAllowLocalIP: true,
  };
}
