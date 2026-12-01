import createMDX from '@next/mdx'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the tracing root to this directory. A stray package-lock.json in the
  // home directory otherwise wins the inference and Next traces from there.
  outputFileTracingRoot: import.meta.dirname,
  // Lint is not a build gate: Next 16 no longer runs it during `next build`.
  // Run `pnpm lint` deliberately.
}

// Posts under /writing are MDX, compiled at build time, so nothing new runs in
// the Worker. Turbopack takes plugins by name, not as imported functions.
const withMDX = createMDX({
  options: {
    remarkPlugins: [['remark-gfm']],
  },
})

export default withMDX(nextConfig)
