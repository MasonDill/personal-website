import type { MDXComponents } from 'mdx/types'

// Required by @next/mdx in the App Router. Posts style their elements through
// `.post` in globals.css rather than by swapping components here, so every era
// can draw the same markup its own way.
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return components
}
