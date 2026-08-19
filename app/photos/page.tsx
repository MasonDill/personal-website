import Link from 'next/link'
import type { Metadata } from 'next'
import { Camera } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Photos',
}

// Drop image files in public/photos and list them here to fill this page.
const photos: { src: string; alt: string }[] = []

export default function Photos() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">Photos</h1>

      {photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center border border-dashed rounded-lg py-16 sm:py-20 px-6">
          <Camera className="h-8 w-8 text-muted-foreground mb-4" />
          <p className="text-muted-foreground max-w-md">
            Nothing here yet. I keep meaning to put some photos up.
          </p>
          <Link href="/projects" className="text-primary hover:underline mt-4">
            Have a look at my projects instead
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {photos.map((photo) => (
            <div key={photo.src} className="relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt}
                className="object-cover rounded-lg w-full h-full"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
