import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'

import { EraProvider } from '@/components/era-provider'
import { SiteNav, SiteFooter } from '@/components/site-nav'

const inter = Inter({ subsets: ['latin'] })

const description =
  'Test automation engineer at Anduril. I build the rigs that decide whether a board is any good before it flies.'

export const metadata: Metadata = {
  metadataBase: new URL('https://dill.digital'),
  title: {
    default: 'Mason Dill',
    template: '%s · Mason Dill',
  },
  description,
  openGraph: {
    title: 'Mason Dill',
    description,
    url: 'https://dill.digital',
    siteName: 'Mason Dill',
    images: [{ url: '/portrait.png', width: 1200, height: 1200, alt: 'Mason Dill' }],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Mason Dill',
    description,
    images: ['/portrait.png'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen min-h-dvh flex flex-col`}>
        {/* The era wraps the nav and the footer as well as the page, because
            it is the site that is dated, not one route. */}
        <EraProvider>
          <SiteNav />
          <div className="flex-grow flex flex-col">{children}</div>
          <SiteFooter />
        </EraProvider>
      </body>
    </html>
  )
}
