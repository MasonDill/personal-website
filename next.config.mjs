/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Lint is run deliberately via `pnpm lint`, not as a deploy gate --
    // a stray unescaped apostrophe should not be able to take the site down.
    ignoreDuringBuilds: true,
  },
}

export default nextConfig
