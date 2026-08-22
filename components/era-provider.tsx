'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { ERAS, ERA_CLASS, type Era } from '@/lib/era'
import { ParallaxWorld } from '@/components/parallax-world'

// Renamed from about-era when the switch stopped being the about page's. The
// old key is deliberately not read; only choices made with the site-wide
// control carry forward.
const STORAGE_KEY = 'site-era'

type EraContextValue = { era: Era; eras: Era[]; travel: (next: Era) => void }

// Defaulting to Phosphor keeps consumers rendered outside the provider aligned
// with the site's first-visit experience.
const EraContext = createContext<EraContextValue>({
  era: 'early',
  eras: ERAS,
  travel: () => {},
})

export const useEra = () => useContext(EraContext)

/**
 * Holds the era for the whole site and paints the surface every page sits on.
 *
 * Phosphor is both the server-rendered default and where a first-time visitor
 * lands. It is the site's strongest signature; the switch makes the quieter
 * interfaces available without diluting that first impression.
 */
export function EraProvider({ children }: { children: ReactNode }) {
  const [era, setEra] = useState<Era>('early')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved && (ERAS as string[]).includes(saved)) setEra(saved as Era)
    } catch {
      // Storage can be unavailable in hardened/private browsing contexts.
      // The Phosphor server-rendered default remains fully usable without it.
    }
  }, [])

  const travel = useCallback((next: Era) => {
    setEra(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Persisting the preference is optional; changing the live UI is not.
    }
  }, [])

  const value = useMemo(() => ({ era, eras: ERAS, travel }), [era, travel])

  return (
    <EraContext.Provider value={value}>
      {/* Two elements, not one: every era rule is a descendant selector on
          .era-page, so the class carrying the era cannot be the element
          carrying the surface. */}
      <div className={`era ${ERA_CLASS[era]} flex-1 flex flex-col`}>
        <ParallaxWorld active={era === 'parallax'} />
        <div className="era-page flex-1 flex flex-col">{children}</div>
      </div>
    </EraContext.Provider>
  )
}
