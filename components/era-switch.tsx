'use client'

import { ERAS, SHELL } from '@/lib/era'
import { useEra } from '@/components/era-provider'

/**
 * The site's era switch. Oldest on the left.
 *
 * On a phone it sits on the bottom edge, so it stays reachable and stays
 * visible while a page is being read; from md it is an item in the site
 * header, which is where a control that governs the whole site belongs.
 *
 * Those are two instances rather than one that moves, and they have to be:
 * the header carries backdrop-blur, and a filtered element is the containing
 * block for its fixed descendants, so a bar rendered inside the header and
 * pinned to `bottom: 0` pins itself to the bottom of the header rather than
 * the bottom of the screen. The phone instance is therefore mounted in the
 * layout, outside the header. Each takes its own id, since a label points at
 * exactly one input.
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

  return (
    <>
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
          onClick={() => travel(ERAS[index - 1])}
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
          onClick={() => travel(ERAS[index + 1])}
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
        onClick={() => travel(ERAS[index - 1])}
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
        onChange={(e) => travel(ERAS[Number(e.target.value)])}
        aria-valuetext={`${SHELL[era].name} — ${SHELL[era].label}, ${SHELL[era].year}`}
      />
      <button
        type="button"
        className="era-step"
        data-step="next"
        disabled={index === ERAS.length - 1}
        onClick={() => travel(ERAS[index + 1])}
      >
        <span className="sr-only">Later era</span>
      </button>
    </div>
    </>
  )
}
