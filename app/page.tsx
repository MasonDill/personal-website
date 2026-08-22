'use client'

import Link from 'next/link'
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react'
import type { CSSProperties } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { useEra } from '@/components/era-provider'
import type { Era } from '@/lib/era'
import quotes from '@/public/quotes.json'
import { RIFF_MODEL, SCRY_LABELS } from '@/lib/riff'

const initialPassions = [
  "programming",
  "electronic design",
  "embedded systems",
  "national defense",
  "avionics",
  "telecommunications",
  "systems engineering",
  "signal processing",
  "autonomous systems",
  "music",
  "robotics",
  "open source",
  "RF",
  "IoT",
  "distributed systems",
  "decentralization",
  "privacy",
  "trustworthy systems",
  "America"
]

// How many recently shown labels are kept out of the front of the next
// shuffle. Larger spaces repeats further apart; it must stay well under
// SCRY_LABELS.length or there is nothing left to deal.
const RECENT_LABEL_MEMORY = 6

// Must match the animation durations on .reel-spin in globals.css: the reel is
// collapsed back to one row when this elapses, and trimming it early would cut
// the change off mid-flight. Each era changes the word its own way and so has
// its own clock.
const SPIN_MS: Record<Era, number> = {
  early: 900,
  retro: 900,
  modern: 1400,
}

// How many rows are dealt into the reel for one change. Today's throw wants a
// varying number so consecutive spins do not read as the same canned
// animation; 1969 does not travel at all, so it needs exactly one; and 1994
// needs the list it drops open to be a fixed length, because the focus
// rectangle steps down it a row at a time.
const REEL_ROWS: Record<Era, () => number> = {
  early: () => 1,
  retro: () => 4,
  modern: () => 8 + Math.floor(Math.random() * 6),
}


// Fisher-Yates.
function shuffle<T>(array: T[]) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

export default function Home() {
  // Each era sets its own font, and the reel is sized in pixels, so a change
  // of era has to re-measure or the word is clipped by the width the previous
  // era's font was measured at.
  const { era } = useEra()
  // The reel holds the words currently stacked in the spinner. It grows by a
  // handful on each spin and is collapsed back to the settled word once the
  // transition ends, so it cannot climb without bound over a long visit.
  const [reel, setReel] = useState<string[]>([initialPassions[0]])
  const [reelIndex, setReelIndex] = useState(0)
  const [spinning, setSpinning] = useState(false)
  // Order is reshuffled per visit (below), so the reel reads from here rather
  // than from the source list.
  const passionOrder = useRef<string[]>(initialPassions)
  const passionCursor = useRef(0)
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reelRef = useRef<HTMLSpanElement>(null)
  const sizerRef = useRef<HTMLSpanElement>(null)
  const [reelWidth, setReelWidth] = useState<number | null>(null)
  const [quoteIndex, setQuoteIndex] = useState<number | null>(null)
  const [scryLabel, setScryLabel] = useState<string>(SCRY_LABELS[0])
  // Drawing each label independently at random repeated one back-to-back
  // often enough to make the set look smaller than it is (a 1-in-35 chance
  // every step, which a visitor clicking through quotes hits quickly). Deal
  // from a shuffled deck instead: every label appears once before any repeats.
  const labelDeck = useRef<string[]>([])
  const recentLabels = useRef<string[]>([])
  // A generation takes a second or two, and the quote can change while it is
  // still streaming. Without these, the reply to the quote you just left
  // arrives and attaches itself to the one now on screen.
  const riffRequest = useRef(0)
  const riffAbort = useRef<AbortController | null>(null)

  const abandonRiff = useCallback(() => {
    riffRequest.current += 1
    riffAbort.current?.abort()
    riffAbort.current = null
  }, [])

  const drawLabel = useCallback(() => {
    if (labelDeck.current.length === 0) {
      // Cards are dealt off the end, so the tail is what gets shown first.
      // A fresh shuffle can deal a label that was near the end of the last
      // deck, which reads as a repeat even though a full deck separates them
      // in principle -- the seam is the one case the deck does not cover.
      // Push anything shown recently out of the tail before dealing.
      const deck = shuffle<string>([...SCRY_LABELS])
      const spacing = Math.min(RECENT_LABEL_MEMORY, deck.length - 1)
      for (let i = deck.length - 1; i >= deck.length - spacing; i--) {
        // Re-check after each swap: the card traded in from the front may
        // itself be a recent one, and this slot is not revisited.
        let attempts = 0
        while (recentLabels.current.includes(deck[i]) && attempts++ < 20) {
          const j = Math.floor(Math.random() * (deck.length - spacing));
          [deck[i], deck[j]] = [deck[j], deck[i]]
        }
      }
      labelDeck.current = deck
    }

    const label = labelDeck.current.pop() as string
    recentLabels.current = [label, ...recentLabels.current].slice(
      0,
      RECENT_LABEL_MEMORY,
    )
    return label
  }, [])
  const [riff, setRiff] = useState('')
  const [riffState, setRiffState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')

  useEffect(() => {
    // Reshuffle so a visitor does not always meet the same opening words. The
    // cursor rewinds to -1 so the first spin lands on the new order's head.
    passionOrder.current = shuffle([...initialPassions])
    passionCursor.current = -1

    // Chosen after mount so server and client markup agree.
    setQuoteIndex(Math.floor(Math.random() * quotes.length))
    setScryLabel(drawLabel())
  }, [drawLabel])

  // Stepping to another quote drops the remark that belonged to the previous
  // one, and draws a fresh invitation to ask for the next.
  const stepQuote = useCallback((delta: number) => {
    setQuoteIndex((prev) =>
      prev === null ? null : (prev + delta + quotes.length) % quotes.length,
    )
    abandonRiff()
    setRiff('')
    setRiffState('idle')
    setScryLabel(drawLabel())
  }, [drawLabel, abandonRiff])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const intervalId = setInterval(() => {
      const steps = reduce ? 1 : REEL_ROWS[era]()
      const incoming: string[] = []
      for (let i = 0; i < steps; i++) {
        passionCursor.current = (passionCursor.current + 1) % passionOrder.current.length
        incoming.push(passionOrder.current[passionCursor.current])
      }

      setReel((prev) => [...prev, ...incoming])
      setReelIndex((prev) => prev + steps)
      setSpinning(!reduce)

      // Drop the spent rows once the throw has finished. The animation class
      // comes off in the same commit as the offset resets to zero, and the row
      // it settled on becomes the only row, so the swap is invisible.
      settleTimer.current = setTimeout(
        () => {
          setSpinning(false)
          setReel([passionOrder.current[passionCursor.current]])
          setReelIndex(0)
        },
        reduce ? 0 : SPIN_MS[era],
      )
    }, 3000) // Change passion every 3 seconds

    return () => {
      clearInterval(intervalId)
      if (settleTimer.current) clearTimeout(settleTimer.current)
    }
    // Changing era restarts the interval, which is right: the new era's change
    // takes a different length of time and deals a different number of rows.
  }, [era])

  // Where the reel is headed: the last row appended is the word it settles on.
  const settledPassion = reel[reelIndex] ?? reel[reel.length - 1]

  // Width has to be a number for the transition to run at all -- an element
  // sized by its content jumps instead. Measured before paint so the first
  // frame of the spin already has the new target.
  //
  // The sizer must be shrink-to-fit for this to work in both directions. As a
  // block it takes its parent's width, and scrollWidth only exceeds that when
  // the text overflows -- so a longer word measured correctly and a shorter one
  // reported the box's current width instead, and the reel could only ever grow.
  useLayoutEffect(() => {
    if (sizerRef.current) setReelWidth(sizerRef.current.offsetWidth + 1)
  }, [settledPassion, era])

  const fetchRiff = useCallback(async (regenerate = false) => {
    if (quoteIndex === null) return

    // Anything already in flight is now stale, including an earlier click of
    // this same button.
    abandonRiff()
    const controller = new AbortController()
    riffAbort.current = controller
    const request = riffRequest.current
    const isCurrent = () => request === riffRequest.current

    setRiffState('loading')
    setRiff('')

    try {
      const response = await fetch(
        `/api/quote-riff?i=${quoteIndex}${regenerate ? '&regenerate=1' : ''}`,
        { signal: controller.signal },
      )

      if (!response.ok || !response.body) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let text = ''

      // Render as it arrives so a cold generation reads as thinking rather
      // than as a stall.
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (!isCurrent()) return
        text += decoder.decode(value, { stream: true })
        setRiff(text)
      }

      if (!isCurrent()) return

      // A stream that fails mid-flight still closes cleanly, so an empty body
      // is the signal that generation failed -- otherwise the UI would sit on
      // "Thinking..." forever.
      setRiffState(text.trim() ? 'done' : 'error')
    } catch (error) {
      // An abandoned request is not a failure -- its quote is gone.
      if (!isCurrent() || controller.signal.aborted) return
      console.error('Error fetching quote riff:', error)
      setRiffState('error')
    }
  }, [quoteIndex, abandonRiff])

  const quote = quoteIndex === null ? null : quotes[quoteIndex]

  return (
    <main className="relative flex-1 flex flex-col px-4 sm:px-6 lg:px-8 py-4 [@media(max-height:700px)]:py-3 sm:py-10">
      {/* The hero takes every row the quote does not, and centres itself in
          it. That is what puts the headline in the middle of a phone screen
          instead of against the top, and it is also what makes the reply
          work: when the reply opens the quote grows, this region shrinks by
          exactly that much, and the headline rises to suit. The page never
          gets taller, so it never starts scrolling. On a screen with room for
          it the quote is lifted out of the flow and pinned to the bottom
          instead, and this region is simply the whole page. */}
      <div className="flex-1 flex items-center justify-center min-h-0">
      {/* w-full is load-bearing. As a flex item this block would otherwise be
          shrink-to-fit, so its width would track the widest line inside it --
          which is the rotating word. Every change of word would resize the
          block and justify-center would re-centre it, sliding the headline and
          the label around. Filling the row instead makes the block's width a
          constant, which is what the split inside the paragraph below relies
          on to hold the label still. */}
      <div className="text-center w-full">
        <h1 className="text-4xl [@media(max-height:700px)]:text-3xl sm:text-6xl font-bold tracking-tight mb-3 [@media(max-height:700px)]:mb-2 sm:mb-6">Hi, I&apos;m Mason</h1>
        {/* Below md the word keeps its own line: the long entries ("systems
            engineering") wrapped while the short ones did not, so the page
            below jumped a line every three seconds, and there is not room for
            both on one line anyway.

            From md up they share a line and the line centres as a whole, which
            means the label either side of it has to move when the word changes
            width. Snapping is what looked wrong, not the movement, so the reel
            is given an explicit width and that width is transitioned on the
            same curve as the spin. The label glides to its new position while
            the word is still arriving, and the two settle together. The width
            comes from measuring the sizer below, which is nowrap and so keeps
            reporting its content width even while its box is constrained. */}
        <p className="text-lg sm:text-2xl mb-6 [@media(max-height:700px)]:mb-3 sm:mb-10 min-h-[3.5rem] md:min-h-0">
          I&apos;m passionate about{' '}
          <span
            ref={reelRef}
            style={
              {
                '--w': reelWidth === null ? undefined : `${reelWidth}px`,
                '--i': reelIndex,
              } as CSSProperties
            }
            className={`reel relative block overflow-hidden text-primary font-semibold md:inline-block md:align-bottom ${
              spinning ? 'reel-land' : ''
            }`}
          >
            {/* Both the height of the window and, once measured, its width.
                inline-block, not block: see the measurement note above. */}
            <span
              ref={sizerRef}
              aria-hidden="true"
              className="reel-row invisible inline-block whitespace-nowrap align-top"
            >
              {settledPassion}
            </span>
            {/* The focus rectangle 1994 steps down its open list. Present in
                every era's markup and drawn by none of the others, the way the
                window buttons are. */}
            <span aria-hidden="true" className="reel-mark" />
            <span
              aria-hidden="true"
              className={`reel-track absolute inset-x-0 top-0 ${spinning ? 'reel-spin' : ''}`}
            >
              {reel.map((passion, i) => (
                <span
                  key={`${passion}-${i}`}
                  className="reel-row block whitespace-nowrap text-center md:text-left"
                >
                  {passion}
                </span>
              ))}
            </span>
            <span className="sr-only">{settledPassion}</span>
          </span>
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center sm:justify-center gap-3 sm:gap-4">
          <Link
            href="/about"
            className="btn px-6 py-3 [@media(max-height:700px)]:py-2 sm:py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Learn More About Me
          </Link>
          <Link
            href="/projects"
            className="btn btn-quiet px-6 py-3 [@media(max-height:700px)]:py-2 sm:py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
          >
            View My Projects
          </Link>
        </div>
      </div>
      </div>

      {/* A different one from public/quotes.json on every visit, and the
          arrows step through the rest of them. Asking for a remark splits
          this into two columns -- quote left, reply right -- so the two read
          as a exchange between equals rather than a footnote under a
          quotation. Below md there is no room for that, so they stack. */}
      <div
        className={`w-full mx-auto mt-4 [@media(max-height:700px)]:mt-2 sm:mt-6 [@media(min-width:768px)_and_(min-height:700px)]:absolute [@media(min-width:768px)_and_(min-height:700px)]:inset-x-0 [@media(min-width:768px)_and_(min-height:700px)]:bottom-10 [@media(min-width:768px)_and_(min-height:700px)]:mt-0 flex items-start md:items-center gap-0.5 sm:gap-2 transition-[max-width] duration-500 ${
          riffState === 'idle' ? 'max-w-2xl' : 'max-w-2xl md:max-w-5xl'
        }`}
      >
        <button
          onClick={() => stepQuote(-1)}
          disabled={quote === null}
          aria-label="Previous quote"
          className="shrink-0 mt-8 md:mt-0 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* The reply column is sized by flex-grow rather than mounted, for the
            same reason its height is: it has to be able to arrive smoothly.
            While idle it must take no width at all -- flex-1 on an empty
            column still splits the row in half, which left the quote sitting
            in the left half of the page rather than centred on it. */}
        <div
          className={`flex-1 min-w-0 flex flex-col md:flex-row md:items-start gap-2 transition-[gap] duration-500 ease-out ${
            quote && riffState !== 'idle' ? 'md:gap-8' : 'md:gap-0'
          }`}
        >
          <figure
            className={`quote flex-1 min-w-0 min-h-24 sm:min-h-32 ${
              riffState === 'idle' ? 'text-center' : 'text-center md:text-right'
            }`}
          >
            {quote && (
              <>
                <blockquote className="text-sm sm:text-base text-muted-foreground italic">
                  &ldquo;{quote.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-2 text-sm text-muted-foreground">
                  &mdash; {quote.source}
                </figcaption>

                {riffState === 'idle' && (
                  <button
                    onClick={() => fetchRiff()}
                    className="scry mt-4 [@media(max-height:700px)]:mt-3 text-sm text-primary hover:underline"
                  >
                    {scryLabel}
                  </button>
                )}
              </>
            )}
          </figure>

          {/* Same markup as the quote above it, deliberately: a blockquote in
              the same face and size, an em-dash attribution under it. The
              reply is the other half of the pair, not an annotation on it. */}
          <div
            className={`grid flex-1 min-w-0 transition-[grid-template-rows,flex-grow] duration-500 ease-out ${
              quote && riffState !== 'idle'
                ? 'grid-rows-[1fr]'
                : 'grid-rows-[0fr] md:grow-0'
            }`}
          >
            <div className="overflow-hidden">
          {quote && riffState !== 'idle' && (
            <figure className="quote min-w-0 text-center md:text-left md:border-l md:border-border md:pl-8">
              <blockquote className="text-sm sm:text-base text-muted-foreground italic">
                {riffState === 'error'
                  ? 'Nothing to add right now.'
                  : riff || 'Thinking…'}
              </blockquote>
              {(riffState === 'done' || riffState === 'error') && (
                <figcaption className="mt-2 text-sm text-muted-foreground">
                  {riffState === 'done' && <>&mdash; {RIFF_MODEL} &middot; </>}
                  <button
                    onClick={() => fetchRiff(true)}
                    className="scry text-primary hover:underline"
                  >
                    {riffState === 'done' ? 'Ask again' : 'Try again'}
                  </button>
                </figcaption>
              )}
            </figure>
          )}
            </div>
          </div>
        </div>

        <button
          onClick={() => stepQuote(1)}
          disabled={quote === null}
          aria-label="Next quote"
          className="shrink-0 mt-8 md:mt-0 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </main>
  )
}
