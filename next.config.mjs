/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the tracing root to this directory. A stray package-lock.json in the
  // home directory otherwise wins the inference and Next traces from there.
  outputFileTracingRoot: import.meta.dirname,
  // Lint is not a build gate: Next 16 no longer runs it during `next build`.
  // Run `pnpm lint` deliberately.
}

export default nextConfig
