'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Github, Mail, Menu, X } from 'lucide-react'

import { EraSwitch } from '@/components/era-switch'

const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/projects', label: 'Projects' },
  { href: '/photos', label: 'Photos' },
  { href: '/contact', label: 'Contact' },
]

const isActive = (href: string, pathname: string) =>
  href === '/' ? pathname === '/' : pathname.startsWith(href)

export function SiteNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // Navigating with the menu open leaves it covering the page it just opened.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <header className="site-nav sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <nav className="relative max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="site-brand font-semibold tracking-tight shrink-0">
          Mason Dill
        </Link>

        <ul className="hidden md:flex items-center gap-6 text-sm">
          {links.map((link) => {
            const active = isActive(link.href, pathname)
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'site-nav-link is-active text-foreground font-medium whitespace-nowrap'
                      : 'site-nav-link text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap'
                  }
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <EraSwitch id="era-nav" className="hidden md:flex" />

        <button
          type="button"
          className="era-menu-button md:hidden -mr-2 inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        {/* Absolute so opening the menu overlays the page instead of shoving it down. */}
        <div
          id="mobile-menu"
          hidden={!open}
          className="era-menu md:hidden absolute inset-x-0 top-full border-b bg-background shadow-lg"
        >
          <ul className="px-2 py-2">
            {links.map((link) => {
              const active = isActive(link.href, pathname)
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'block rounded-md px-4 py-3 text-base font-medium text-foreground bg-accent'
                        : 'block rounded-md px-4 py-3 text-base text-muted-foreground hover:text-foreground hover:bg-accent transition-colors'
                    }
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
          {/* On a phone the switch belongs in the menu, which is where the
              rest of the site-wide navigation already is. It was a bar fixed
              to the bottom edge and could not stay: the bar costs 52px of
              every screen, and the home page is budgeted to exactly one.

              It is named here, and only here. In the header it sits on its own
              and reads as a control; in a list of five links it was a bare
              line with a dot on it, which reads as a divider. Left to be
              discovered is one thing, left unrecognisable is another. */}
          <div className="era-switch-row border-t px-4 py-3 flex items-center justify-between gap-4">
            <span className="era-switch-label">Era</span>
            <EraSwitch id="era-bar" />
          </div>
        </div>
      </nav>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer border-t mt-4 [@media(max-height:700px)]:mt-3 sm:mt-16">
      <div className="max-w-5xl mx-auto px-4 py-4 [@media(max-height:700px)]:py-3 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} Mason Dill</p>
        <div className="flex items-center gap-4 sm:gap-5">
          <a
            href="https://github.com/MasonDill"
            target="_blank"
            rel="noopener noreferrer"
            className="site-footer-link inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
          <a
            href="mailto:mason@dill.digital"
            className="site-footer-link inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <Mail className="h-4 w-4" />
            mason@dill.digital
          </a>
        </div>
      </div>
    </footer>
  )
}
