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
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="panel">
        <Head name="PHOTOS" />
        <div className="console">
          <CommandLine command="photos" />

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
      </div>
    </div>
  )
}
