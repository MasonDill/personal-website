/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the tracing root to this directory. A stray package-lock.json in the
  // home directory otherwise wins the inference and Next traces from there.
  outputFileTracingRoot: import.meta.dirname,
  eslint: {
    // Lint is run deliberately via `pnpm lint`, not as a deploy gate --
    // a stray unescaped apostrophe should not be able to take the site down.
    ignoreDuringBuilds: true,
  },
}

export default nextConfig
