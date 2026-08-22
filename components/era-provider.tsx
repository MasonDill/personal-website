'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { ERAS, ERA_CLASS, type Era } from '@/lib/era'

// Renamed from about-era when the switch stopped being the about page's. The
// old key is deliberately not read: a visitor who once set the site to 1969
// and left comes back to the site as it actually is.
const STORAGE_KEY = 'site-era'

// 1994 is a desktop era. Its whole point is window chrome -- title bars,
// bevels, an Explorer with columns -- and none of that survives a 390px
// screen. Rather than ship a version of it that misrepresents it, a phone is
// offered the two eras that do adapt.
const COMPACT_ERAS: Era[] = ['early', 'modern']

type EraContextValue = { era: Era; eras: Era[]; travel: (next: Era) => void }

// Defaulting to modern rather than throwing on a missing provider keeps the
// era optional for anything rendered outside it.
const EraContext = createContext<EraContextValue>({
  era: 'modern',
  eras: ERAS,
  travel: () => {},
})

export const useEra = () => useContext(EraContext)

/**
 * Holds the era for the whole site and paints the surface every page sits on.
 *
 * The newest era is both the server-rendered default and where a first-time
 * visitor lands: it is the era the site is actually written in, so nothing
 * about arriving at dill.digital announces that the rest of this exists. The
 * switch is left to be found.
 */
export function EraProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<Era>('modern')
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved && (ERAS as string[]).includes(saved)) setChosen(saved as Era)
  }, [])

  // Matches the md breakpoint the rest of the site turns on. Starts false so
  // the server's markup and the first client render agree; the effect corrects
  // it before paint matters.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const apply = () => setCompact(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  const eras = compact ? COMPACT_ERAS : ERAS
  // What is rendered, which is not always what was chosen: a phone falls back
  // rather than showing an era it cannot do justice to. The choice itself is
  // left alone in storage, so a desktop still finds 1994 where it was left.
  const era = eras.includes(chosen) ? chosen : 'modern'

  const travel = (next: Era) => {
    setChosen(next)
    window.localStorage.setItem(STORAGE_KEY, next)
  }

  return (
    <EraContext.Provider value={{ era, eras, travel }}>
      {/* Two elements, not one: every era rule is a descendant selector on
          .era-page, so the class carrying the era cannot be the element
          carrying the surface. */}
      <div className={`era ${ERA_CLASS[era]} flex-1 flex flex-col`}>
        <div className="era-page flex-1 flex flex-col">
          {/* 1994's wallpaper, and only 1994's. Drawn rather than photographed:
              the era's real wallpapers are all still someone's, and a vector
              one costs no request and no bytes worth counting. Absolutely
              positioned behind everything, so no page's height changes. */}
          <div className="wallpaper" aria-hidden="true">
            <svg
              className="wallpaper-art"
              viewBox="0 0 160 100"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <linearGradient id="era-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#16558a" />
                  <stop offset="0.42" stopColor="#4b93cd" />
                  <stop offset="0.68" stopColor="#a8d6ea" />
                  <stop offset="0.8" stopColor="#d8eef5" />
                </linearGradient>
                <linearGradient id="era-hill-far" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#8fb877" />
                  <stop offset="1" stopColor="#6f9e5a" />
                </linearGradient>
                <linearGradient id="era-hill-mid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#6ea254" />
                  <stop offset="1" stopColor="#4f8440" />
                </linearGradient>
                <linearGradient id="era-hill-near" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#5d9445" />
                  <stop offset="1" stopColor="#3c6c30" />
                </linearGradient>
                <filter id="era-cloud" x="-40%" y="-60%" width="180%" height="260%">
                  <feGaussianBlur stdDeviation="2.4" />
                </filter>
              </defs>

              <rect width="160" height="100" fill="url(#era-sky)" />

              <g filter="url(#era-cloud)" fill="#ffffff">
                <g opacity="0.85">
                  <ellipse cx="28" cy="22" rx="15" ry="4.6" />
                  <ellipse cx="36" cy="19" rx="9" ry="4" />
                </g>
                <g opacity="0.6">
                  <ellipse cx="104" cy="15" rx="19" ry="4.2" />
                  <ellipse cx="96" cy="12.5" rx="10" ry="3.4" />
                </g>
                <g opacity="0.5">
                  <ellipse cx="140" cy="33" rx="17" ry="3.6" />
                </g>
                <g opacity="0.42">
                  <ellipse cx="62" cy="38" rx="22" ry="3" />
                </g>
              </g>

              <path
                d="M0,66 C22,57 44,63 68,60 C94,57 120,62 160,54 L160,100 L0,100 Z"
                fill="url(#era-hill-far)"
              />
              <path
                d="M0,79 C26,67 52,76 86,70 C116,65 136,71 160,66 L160,100 L0,100 Z"
                fill="url(#era-hill-mid)"
              />
              <path
                d="M0,95 C30,80 66,88 104,82 C132,77 148,83 160,81 L160,100 L0,100 Z"
                fill="url(#era-hill-near)"
              />
            </svg>
          </div>
          {children}
        </div>
      </div>
    </EraContext.Provider>
  )
}
