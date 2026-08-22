'use client'

import { useCallback, useEffect, useState } from 'react'

import { ERAS, SHELL } from '@/lib/era'
import { useEra } from '@/components/era-provider'

const ERA_STORAGE_KEY = 'site-era'
const HINT_STORAGE_KEY = 'era-hint-seen'

/**
 * The site's era switch. Oldest on the left.
 *
 * It has one instance in the site header at every width. A phone draws that
 * instance as a labelled stepper; from md upward it becomes a range input.
 *
 * It is one range input in every era -- the arrows step it, they are not a
 * second control -- but each era draws it as the thing that era gave you to
 * drag: a rule with the block cursor sitting on it in 1969, a scrollbar with a
 * bevelled thumb and arrow buttons in 1994, a track and a knob today.
 *
 * The glyphs on the arrows come from CSS rather than from here, for the same
 * reason the window buttons do: the markup has to read the same in every era,
 * and an arrow is chrome, not prose.
 */
export function EraSwitch({ id, className = '' }: { id: string; className?: string }) {
  const { era, travel } = useEra()
  const index = ERAS.indexOf(era)
  const [showHint, setShowHint] = useState(false)

  useEffect(() => {
    try {
      // A saved era means this visitor has already discovered the control.
      if (
        !window.localStorage.getItem(ERA_STORAGE_KEY) &&
        !window.localStorage.getItem(HINT_STORAGE_KEY)
      ) {
        setShowHint(true)
      }
    } catch {
      // The switch remains self-explanatory without persistence or the hint.
    }
  }, [])

  const dismissHint = useCallback(() => {
    setShowHint(false)
    try {
      window.localStorage.setItem(HINT_STORAGE_KEY, '1')
    } catch {
      // Dismiss it for this render even if storage is unavailable.
    }
  }, [])

  const chooseEra = useCallback((next: (typeof ERAS)[number]) => {
    dismissHint()
    travel(next)
  }, [dismissHint, travel])

  return (
    <div className="era-control relative shrink-0">
      {/* A phone gets a stepper rather than the slider, and rather than the
          scrollbar 1994 draws the slider as: both want a pointer and a wide
          header. It names the era it is on, because three unlabelled stops on
          a track say nothing -- and it names it rather than dating it, since
          a year is a fact about the machine and not about what you are
          looking at. Which control shows is decided in CSS, and only one of
          them is ever laid out, so the header is unchanged from md up. */}
      <div className="era-pick">
        <button
          type="button"
          className="era-pick-step"
          data-step="prev"
          disabled={index === 0}
          onClick={() => chooseEra(ERAS[index - 1])}
        >
          <span className="sr-only">Earlier era</span>
        </button>
        <span className="era-pick-name" aria-live="polite">
          {SHELL[era].name}
        </span>
        <button
          type="button"
          className="era-pick-step"
          data-step="next"
          disabled={index === ERAS.length - 1}
          onClick={() => chooseEra(ERAS[index + 1])}
        >
          <span className="sr-only">Later era</span>
        </button>
      </div>

      <div className={`era-switch flex items-center justify-center gap-2 text-xs ${className}`}>
        <label htmlFor={id} className="sr-only">
          Travel through time
        </label>
        <button
          type="button"
          className="era-step"
          data-step="prev"
          disabled={index === 0}
          onClick={() => chooseEra(ERAS[index - 1])}
        >
          <span className="sr-only">Earlier era</span>
        </button>
        <input
          id={id}
          type="range"
          min={0}
          max={ERAS.length - 1}
          step={1}
          value={index}
          onChange={(e) => chooseEra(ERAS[Number(e.target.value)])}
          aria-valuetext={`${SHELL[era].name} — ${SHELL[era].label}, ${SHELL[era].year}`}
        />
        <button
          type="button"
          className="era-step"
          data-step="next"
          disabled={index === ERAS.length - 1}
          onClick={() => chooseEra(ERAS[index + 1])}
        >
          <span className="sr-only">Later era</span>
        </button>
        <span className="era-switch-name" aria-live="polite">
          {SHELL[era].name}
        </span>
      </div>

      {showHint && era === 'modern' && (
        <aside className="era-hint" aria-label="Theme switch hint">
          <span>Three interfaces. Try the arrows.</span>
          <button type="button" onClick={dismissHint} aria-label="Dismiss theme hint">
            ×
          </button>
        </aside>
      )}
    </div>
  )
}
