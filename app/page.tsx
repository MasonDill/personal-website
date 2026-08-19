'use client'

import Link from 'next/link'
import { useState, useEffect, useCallback, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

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

// Fisher-Yates.
function shuffle<T>(array: T[]) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

export default function Home() {
  const [passions, setPassions] = useState(initialPassions)
  const [currentPassionIndex, setCurrentPassionIndex] = useState(0)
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
    setPassions(shuffle([...initialPassions]))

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
    const intervalId = setInterval(() => {
      setCurrentPassionIndex((prevIndex) => (prevIndex + 1) % passions.length)
    }, 3000) // Change passion every 3 seconds

    return () => clearInterval(intervalId)
  }, [passions.length])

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
    <main className="relative flex-1 flex flex-col justify-start md:justify-center px-4 sm:px-6 lg:px-8 py-6 [@media(max-height:700px)]:py-3 sm:py-10">
      {/* The headline centres on the viewport rather than on the space left
          over above the quote, which is what kept it in the upper third. On a
          screen with room for it the quote is lifted out of the flow and
          pinned to the bottom; anywhere tighter it stays in flow below the
          hero, where the page is budgeted to fit without scrolling. */}
      <div className="flex items-center justify-center mt-[9dvh] [@media(max-height:700px)]:mt-0 md:mt-0">
      <div className="text-center">
        <h1 className="text-4xl [@media(max-height:700px)]:text-3xl sm:text-6xl font-bold tracking-tight mb-3 [@media(max-height:700px)]:mb-2 sm:mb-6">Hi, I&apos;m Mason</h1>
        {/* The rotating word is the only thing here that changes width, and on a
            narrow screen the long entries ("systems engineering") wrapped while
            the short ones did not -- so the whole page below jumped a line up
            and down every three seconds. Giving the word its own line on mobile
            makes the block exactly two lines whichever word is showing, and the
            reserved height holds even if a longer entry is added later. */}
        <p className="text-lg sm:text-2xl mb-6 [@media(max-height:700px)]:mb-3 sm:mb-10 min-h-[3.5rem] sm:min-h-0">
          I&apos;m passionate about{' '}
          <span className="block sm:inline text-primary font-semibold">
            {passions[currentPassionIndex]}
          </span>
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center sm:justify-center gap-3 sm:gap-4">
          <Link
            href="/about"
            className="bg-primary text-primary-foreground px-6 py-3 [@media(max-height:700px)]:py-2 sm:py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            Learn More About Me
          </Link>
          <Link
            href="/projects"
            className="bg-secondary text-secondary-foreground px-6 py-3 [@media(max-height:700px)]:py-2 sm:py-2 rounded-lg hover:bg-secondary/80 transition-colors"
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
        className={`w-full mx-auto mt-8 [@media(max-height:700px)]:mt-3 sm:mt-24 [@media(min-width:768px)_and_(min-height:700px)]:absolute [@media(min-width:768px)_and_(min-height:700px)]:inset-x-0 [@media(min-width:768px)_and_(min-height:700px)]:bottom-10 [@media(min-width:768px)_and_(min-height:700px)]:mt-0 flex items-start md:items-center gap-0.5 sm:gap-2 transition-[max-width] duration-500 ${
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

        <div className="flex-1 min-w-0 flex flex-col md:flex-row md:items-start gap-4 md:gap-8">
          <figure
            className={`flex-1 min-w-0 min-h-28 sm:min-h-32 ${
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
                    className="mt-4 [@media(max-height:700px)]:mt-3 text-sm text-primary hover:underline"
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
          {quote && riffState !== 'idle' && (
            <figure className="flex-1 min-w-0 text-center md:text-left md:border-l md:border-border md:pl-8">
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
                    className="text-primary hover:underline"
                  >
                    {riffState === 'done' ? 'Ask again' : 'Try again'}
                  </button>
                </figcaption>
              )}
            </figure>
          )}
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
