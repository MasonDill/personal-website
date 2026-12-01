import type { Metadata } from 'next'

import { CommandLine, Head } from '@/components/era-chrome'
import Post from './post.mdx'

// Unlisted until it is finished: no nav link, and kept out of search results.
// Remove `robots` when it goes in the nav.
export const metadata: Metadata = {
  title: 'Building KiCad parts from datasheets with Claude',
  description:
    'A tool that reads a datasheet, generates the KiCad symbol and footprint, and shows its evidence for every value. How it is built and how I check the output.',
  robots: { index: false, follow: false },
}

export default function CreateComponentPost() {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 sm:py-12">
      <article className="panel post">
        <Head name="CREATE-COMPONENT" />

        {/* Notepad's menu bar. 1994 alone draws it, like every page's. */}
        <div className="win-menu" aria-hidden="true">
          <span>File</span>
          <span>Edit</span>
          <span>Search</span>
          <span>Help</span>
        </div>

        <div className="console post-console">
          <CommandLine command="createComponent" />
        </div>

        <div className="panel-body post-body">
          <Post />
        </div>
      </article>
    </div>
  )
}
