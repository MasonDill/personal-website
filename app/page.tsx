'use client'

import Link from 'next/link'
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react'
import type { CSSProperties } from 'react'
import { Camera, ChevronLeft, ChevronRight, FolderClosed, Mail, User } from 'lucide-react'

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
  "AI",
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
  // Glass wipes one edge across the word rather than throwing a drum. A wipe
  // that takes as long as a throw reads as a stall, and it has to travel at an
  // even rate: a decelerating curve finished the motion in the first half and
  // left the rest of the clock with nothing happening in it.
  parallax: 800,
}

// How many rows are dealt into the reel for one change. Today's throw wants a
// varying number so consecutive spins do not read as the same canned
// animation; 1969 does not travel at all, so it needs exactly one; and 1994
// needs the list it drops open to be a fixed length, because the focus
// rectangle steps down it a row at a time. Glass and 1969 do not travel at all
// and take exactly one.
const REEL_ROWS: Record<Era, () => number> = {
  early: () => 1,
  retro: () => 4,
  modern: () => 8 + Math.floor(Math.random() * 6),
  // Glass does not travel either, and its wipe needs both words in the same
  // place at once: exactly one outgoing row and one incoming one, the second
  // lifted out of flow onto the first.
  parallax: () => 1,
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
  const settledPassionRef = useRef(initialPassions[0])
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reelRef = useRef<HTMLSpanElement>(null)
  const sizerRef = useRef<HTMLSpanElement>(null)
  const retroSizerRef = useRef<HTMLSpanElement>(null)
  const [reelWidth, setReelWidth] = useState<number | null>(null)
  const [retroReelWidth, setRetroReelWidth] = useState<number | null>(null)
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

      // A combo box that always chooses its last option gives the game away.
      // Plastic picks any of the four newly dealt rows; the other eras still
      // travel to the end of the reel they animate.
      const targetOffset =
        era === 'retro' && !reduce ? 1 + Math.floor(Math.random() * steps) : steps
      const target = incoming[targetOffset - 1]
      settledPassionRef.current = target

      setReel((prev) => [...prev, ...incoming])
      setReelIndex((prev) => prev + targetOffset)
      setSpinning(!reduce)

      // Drop the spent rows once the throw has finished. The animation class
      // comes off in the same commit as the offset resets to zero, and the row
      // it settled on becomes the only row, so the swap is invisible.
      settleTimer.current = setTimeout(
        () => {
          setSpinning(false)
          setReel([target])
          setReelIndex(0)
        },
        reduce ? 0 : SPIN_MS[era],
      )
    }, 3000) // Change passion every 3 seconds

    return () => {
      clearInterval(intervalId)
      if (settleTimer.current) clearTimeout(settleTimer.current)
      // Clearing that timeout would otherwise abandon a change that was in
      // flight: the rows stay dealt and `spinning` stays true, so 1994's list
      // hangs open for good and 1969 never blooms back. Settle it by hand.
      //
      // From the reel rather than from the cursor, which is -1 until the first
      // tick. This cleanup runs well before that: the era arrives from
      // localStorage just after mount, so the very first thing it did was
      // write passionOrder[-1] -- undefined -- into the reel and blank the
      // word until the next change three seconds later.
      setSpinning(false)
      setReel((prev) => (prev.length > 1 ? [settledPassionRef.current] : prev))
      setReelIndex(0)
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

  // A Windows combo box is sized for its option set, not for whichever option
  // happens to be selected. Measure in the live era font rather than guessing
  // in `ch`, since several of these labels are proportional-width strings.
  useLayoutEffect(() => {
    if (!retroSizerRef.current) return
    const widths = Array.from(retroSizerRef.current.children, (child) =>
      (child as HTMLElement).offsetWidth,
    )
    setRetroReelWidth(Math.max(...widths) + 1)
  }, [era])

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

      const finalText = decoder.decode()
      if (finalText) {
        text += finalText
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

  // Dragging the quote sideways steps it, the same as the arrows do. Pointer
  // events rather than touch, so a mouse drag and a swipe are one code path.
  // The threshold is deliberately past a slip of the finger: below it the
  // gesture is nothing, so a tap on the reply button still reads as a tap.
  const DRAG_THRESHOLD = 48
  // How far off centre the incoming quote starts, and how long it takes to
  // arrive. Slow enough to be watched: at 300ms it was over before the eye
  // had followed it, which read as the quote teleporting rather than moving.
  const DRAG_ENTRY = 170
  const SLIDE_MS = 540
  // Falling back to centre is a smaller motion and nothing has changed, so it
  // does not need as long.
  const SNAP_MS = 380
  const dragStart = useRef<number | null>(null)
  const slideRef = useRef<HTMLDivElement>(null)

  // Driven straight at the node rather than through state. A pointermove
  // fires every frame, and re-rendering this page that often to move one
  // element is what would make the drag feel worse than not having it. React
  // does not clear inline styles it never set, so the transform survives the
  // re-render that changing quote causes.
  const slideTo = useCallback((x: number, ms: number) => {
    const el = slideRef.current
    if (!el) return
    el.style.transition =
      ms === 0
        ? 'none'
        : `transform ${ms}ms cubic-bezier(0.22, 0.86, 0.3, 1), opacity ${ms}ms ease-out`
    el.style.transform = x === 0 ? '' : `translateX(${x}px)`
    el.style.opacity = x === 0 ? '' : String(1 - Math.min(Math.abs(x) / 460, 0.32))
  }, [])

  // Step, and bring the new quote in from the side it is arriving from. The
  // arrows go through here too, so clicking one and dragging produce the same
  // motion rather than a jump and a slide.
  //
  // The offset is written with no transition, the browser is forced to take
  // that as the starting point, and only then does it animate to centre --
  // otherwise both writes land in one style pass and it slides from wherever
  // it already was, which is the wrong side.
  const stepAndSlide = useCallback(
    (delta: number) => {
      stepQuote(delta)
      slideTo(delta > 0 ? DRAG_ENTRY : -DRAG_ENTRY, 0)
      void slideRef.current?.offsetWidth
      slideTo(0, SLIDE_MS)
    },
    [stepQuote, slideTo],
  )

  // One to one until it has clearly gone far enough, then increasingly less,
  // so the end of a long drag pulls against you instead of flying off.
  const damp = (moved: number) => {
    const free = 150
    const size = Math.abs(moved)
    const pulled = size <= free ? size : free + (size - free) * 0.28
    return Math.sign(moved) * pulled
  }

  const onDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    // Let a real control have the gesture: the arrows and the reply button
    // are inside this region and a drag beginning on one is a click.
    if ((event.target as HTMLElement).closest('button, a')) return
    dragStart.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
    slideTo(0, 0)
  }

  const onDragMove = (event: React.PointerEvent) => {
    if (dragStart.current === null) return
    slideTo(damp(event.clientX - dragStart.current), 0)
  }

  const onDragEnd = (event: React.PointerEvent) => {
    const from = dragStart.current
    dragStart.current = null
    if (from === null) return

    const moved = event.clientX - from
    if (quote === null || Math.abs(moved) < DRAG_THRESHOLD) {
      // Not far enough to count, so it falls back to where it started.
      slideTo(0, SNAP_MS)
      return
    }

    // Dragging left pulls the next quote in from the right, which is the way
    // every carousel that has ever been swiped behaves.
    stepAndSlide(moved < 0 ? 1 : -1)
  }

  return (
    <main className="home-main relative isolate flex-1 flex flex-col px-4 sm:px-6 lg:px-8 py-4 [@media(max-height:700px)]:py-3 sm:py-10">
      {/* 1969 alone draws this: a trace running behind the page on a
          graticule, which is what the decade's instruments actually showed.
          Absolutely positioned, so it costs the one-screen budget nothing. */}
      {/* Shortcuts on the desktop. They go the same places the header does --
          a desktop's icons duplicate its Start menu, which is the joke -- so
          no era is left saying less than another when only 1994 draws them. */}
      <div className="desktop-icons">
        <Link href="/about" className="desktop-icon">
          <User className="desktop-glyph" aria-hidden="true" />
          <span>About Me</span>
        </Link>
        <Link href="/projects" className="desktop-icon">
          <FolderClosed className="desktop-glyph" aria-hidden="true" />
          <span>Projects</span>
        </Link>
        <Link href="/photos" className="desktop-icon">
          <Camera className="desktop-glyph" aria-hidden="true" />
          <span>Photos</span>
        </Link>
        <Link href="/contact" className="desktop-icon">
          <Mail className="desktop-glyph" aria-hidden="true" />
          <span>Contact</span>
        </Link>
      </div>

      <div className="scope" aria-hidden="true">
        <svg className="scope-svg" viewBox="0 0 200 40" preserveAspectRatio="none">
          <path className="scope-trace" d="M0,20 Q5,6 10,20 Q15,34 20,20 Q25,6 30,20 Q35,34 40,20 Q45,6 50,20 Q55,34 60,20 Q65,6 70,20 Q75,34 80,20 Q85,6 90,20 Q95,34 100,20 Q105,6 110,20 Q115,34 120,20 Q125,6 130,20 Q135,34 140,20 Q145,6 150,20 Q155,34 160,20 Q165,6 170,20 Q175,34 180,20 Q185,6 190,20 Q195,34 200,20" />
        </svg>
      </div>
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
      <div className="hero-window text-center w-full">
        {/* 1994 draws this as the window's title bar; nothing else does. */}
        <div className="hero-titlebar" aria-hidden="true">
          <span>WELCOME.EXE</span>
          <span className="panel-controls">
            <span>_</span>
            <span>□</span>
            <span>✕</span>
          </span>
        </div>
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
                '--retro-w': retroReelWidth === null ? undefined : `${retroReelWidth}px`,
                '--i': reelIndex,
                '--pick-steps': Math.max(reelIndex, 1),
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
              {/* 1994's selection. A highlight has to be white on navy, and
                  there is no way to recolour one row of a list from outside
                  it -- so this is a second copy of the list, clipped to a
                  single row and painted the other way round. The bar steps
                  down the list while the copy inside it slides up by exactly
                  as much, so what shows through is always the row it is
                  sitting on. Every other era leaves it undrawn. */}
              <span className="reel-mark">
                <span className="reel-mark-track">
                  {reel.map((passion, i) => (
                    <span
                      key={`mark-${passion}-${i}`}
                      className="reel-row block whitespace-nowrap text-center md:text-left"
                    >
                      {passion}
                    </span>
                  ))}
                </span>
              </span>
            </span>
            <span className="sr-only">{settledPassion}</span>
          </span>
          <span ref={retroSizerRef} aria-hidden="true" className="retro-reel-sizer">
            {initialPassions.map((passion) => <span key={passion}>{passion}</span>)}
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
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={() => {
          dragStart.current = null
          slideTo(0, SNAP_MS)
        }}
        className={`quote-drag w-full mx-auto mt-4 [@media(max-height:700px)]:mt-2 sm:mt-6 [@media(min-width:768px)_and_(min-height:700px)]:absolute [@media(min-width:768px)_and_(min-height:700px)]:inset-x-0 [@media(min-width:768px)_and_(min-height:700px)]:bottom-10 [@media(min-width:768px)_and_(min-height:700px)]:mt-0 flex items-start md:items-center gap-0.5 sm:gap-2 transition-[max-width] duration-500 ${
          riffState === 'idle' ? 'max-w-2xl' : 'max-w-2xl md:max-w-5xl'
        }`}
      >
        <button
          onClick={() => stepAndSlide(-1)}
          disabled={quote === null}
          aria-label="Previous quote"
          className="quote-arrow shrink-0 mt-8 md:mt-0 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* The reply column is sized by flex-grow rather than mounted, for the
            same reason its height is: it has to be able to arrive smoothly.
            While idle it must take no width at all -- flex-1 on an empty
            column still splits the row in half, which left the quote sitting
            in the left half of the page rather than centred on it. */}
        {/* A layer of its own for the drag to move. Everything else in this
            row already carries a transition, and an inline one -- which is
            what the drag sets -- replaces rather than joins it. */}
        <div ref={slideRef} className="quote-slide flex-1 min-w-0">
        <div
          className={`flex flex-col md:flex-row md:items-start gap-2 transition-[gap] duration-500 ease-out ${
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
        </div>

        <button
          onClick={() => stepAndSlide(1)}
          disabled={quote === null}
          aria-label="Next quote"
          className="quote-arrow shrink-0 mt-8 md:mt-0 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </main>
  )
}
