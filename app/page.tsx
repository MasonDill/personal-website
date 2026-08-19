'use client'

import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'

import quotes from '@/public/quotes.json'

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
  "test automation",
  "privacy",
  "trustworthy systems",
  "America"
]

export default function Home() {
  const [passions, setPassions] = useState(initialPassions)
  const [currentPassionIndex, setCurrentPassionIndex] = useState(0)
  const [quoteIndex, setQuoteIndex] = useState<number | null>(null)
  const [riff, setRiff] = useState('')
  const [riffState, setRiffState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')

  useEffect(() => {
    // Fisher-Yates shuffle algorithm
    const shuffleArray = (array: string[]) => {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    setPassions(shuffleArray([...initialPassions]))

    // Chosen after mount so server and client markup agree.
    setQuoteIndex(Math.floor(Math.random() * quotes.length))
  }, [])

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentPassionIndex((prevIndex) => (prevIndex + 1) % passions.length)
    }, 3000) // Change passion every 3 seconds

    return () => clearInterval(intervalId)
  }, [passions.length])

  const fetchRiff = useCallback(async () => {
    if (quoteIndex === null) return

    setRiffState('loading')
    setRiff('')

    try {
      const response = await fetch(`/api/quote-riff?i=${quoteIndex}`)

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
        text += decoder.decode(value, { stream: true })
        setRiff(text)
      }

      // A stream that fails mid-flight still closes cleanly, so an empty body
      // is the signal that generation failed -- otherwise the UI would sit on
      // "Thinking..." forever.
      setRiffState(text.trim() ? 'done' : 'error')
    } catch (error) {
      console.error('Error fetching quote riff:', error)
      setRiffState('error')
    }
  }, [quoteIndex])

  const quote = quoteIndex === null ? null : quotes[quoteIndex]

  return (
    <main className="flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-24 min-h-[70vh]">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Hi, I&apos;m Mason</h1>
        <p className="text-xl mb-8">
          I&apos;m passionate about{' '}
          <span className="text-primary font-semibold">
            {passions[currentPassionIndex]}
          </span>
        </p>
        <div className="space-y-4 sm:space-y-0 sm:space-x-4">
          <Link
            href="/about"
            className="inline-block bg-primary text-primary-foreground px-6 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            Learn More About Me
          </Link>
          <Link
            href="/projects"
            className="inline-block bg-secondary text-secondary-foreground px-6 py-2 rounded-lg hover:bg-secondary/80 transition-colors"
          >
            View My Projects
          </Link>
        </div>
      </div>

      {/* A different one from public/quotes.json on every visit. */}
      <figure className="max-w-xl mx-auto mt-24 text-center min-h-32">
        {quote && (
          <>
            <blockquote className="text-muted-foreground italic">
              &ldquo;{quote.quote}&rdquo;
            </blockquote>
            <figcaption className="mt-2 text-sm text-muted-foreground">
              &mdash; {quote.source}
            </figcaption>

            {riffState === 'idle' ? (
              <button
                onClick={fetchRiff}
                className="mt-4 text-sm text-primary hover:underline"
              >
                Claude&apos;s take
              </button>
            ) : (
              <>
                <p className="mt-4 text-sm text-muted-foreground">
                  {riffState === 'error'
                    ? 'Nothing to add right now.'
                    : riff || 'Thinking…'}
                </p>
                {riffState === 'done' && (
                  <p className="mt-2 text-xs text-muted-foreground/70">
                    Written by Claude. It makes claims about who said what, and
                    it has not been fact-checked.
                  </p>
                )}
              </>
            )}
          </>
        )}
      </figure>
    </main>
  )
}
