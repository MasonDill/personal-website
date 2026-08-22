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

// Renamed from about-era when the switch stopped being the about page's. The
// old key is deliberately not read: a visitor who once set the site to 1969
// and left comes back to the site as it actually is.
const STORAGE_KEY = 'site-era'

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
  const [era, setEra] = useState<Era>('modern')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved && (ERAS as string[]).includes(saved)) setEra(saved as Era)
    } catch {
      // Storage can be unavailable in hardened/private browsing contexts.
      // The modern server-rendered default remains fully usable without it.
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
        <div className="era-page flex-1 flex flex-col">{children}</div>
      </div>
    </EraContext.Provider>
  )
}
