import Link from 'next/link'
import type { Metadata } from 'next'

import { CommandLine, Head } from '@/components/era-chrome'

export const metadata: Metadata = {
  title: 'Photos',
}

// Drop image files in public/photos and list them here to fill this page.
const photos: { src: string; alt: string }[] = []

export default function Photos() {
  return (
    <div className="page page-photos w-full max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="panel">
        <Head name="PHOTOS" />

        {/* An image viewer's menu bar, toolbar and status line. 1994 alone
            draws them; every other era leaves them in the markup and does
            nothing with them, the way it does with the window buttons. */}
        <div className="win-menu" aria-hidden="true">
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
          <span>Page</span>
          <span>Help</span>
        </div>
        <div className="win-toolbar" aria-hidden="true">
          <span className="win-tool">Open</span>
          <span className="win-tool">Zoom</span>
          <span className="win-tool">Rotate</span>
        </div>

        <div className="console">
          <CommandLine command="photos" />

          <h1 className="page-title">Photos</h1>

          {photos.length === 0 ? (
            // What an empty directory actually says, rather than a drawing of
            // a camera. It reads as the machine answering in every era.
            <div className="empty">
              <p>total 0</p>
              <p className="empty-note">
                Nothing here yet. I keep meaning to put some photos up.
              </p>
              <Link href="/projects" className="action">
                Have a look at my projects instead
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {photos.map((photo) => (
                <div key={photo.src} className="portrait-frame relative aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="object-cover w-full h-full"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="win-status" aria-hidden="true">
          Ready
        </div>
      </div>
    </div>
  )
}
