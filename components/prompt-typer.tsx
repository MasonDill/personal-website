'use client'

import { useEffect, useState } from 'react'

// Things half-started and thought better of. They are chrome, not prose: the
// point is the hesitation, not any particular line.
const DRAFTS = [
  'cd ~/projects',
  'ls ideas/',
  'make clean',
  'git checkout -b',
  'vim notes.txt',
  'whoami',
  'claude',
  'cat plans.txt',
  'grep -r "why" .',
]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const between = (a: number, b: number) => a + Math.random() * (b - a)

export function PromptTyper() {
  const [text, setText] = useState('')
  // A real terminal stops blinking while it is being typed into. Holding the
  // caret steady during a burst is most of what sells this as someone at a
  // keyboard rather than an animation on a loop.
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false

    const run = async () => {
      await sleep(1400)
      let n = Math.floor(Math.random() * DRAFTS.length)

      while (!cancelled) {
        const line = DRAFTS[n % DRAFTS.length]

        setBusy(true)
        for (let i = 1; i <= line.length; i++) {
          if (cancelled) return
          setText(line.slice(0, i))
          // Jittered, and slower after a space, which is where a hesitant
          // typist actually pauses.
          await sleep(line[i - 1] === ' ' ? between(130, 260) : between(45, 115))
        }

        setBusy(false)
        await sleep(between(1100, 2100))

        setBusy(true)
        for (let i = line.length - 1; i >= 0; i--) {
          if (cancelled) return
          setText(line.slice(0, i))
          await sleep(between(22, 48))
        }

        setBusy(false)
        await sleep(between(600, 1400))
        n++
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <p className="prompt" aria-hidden="true">
      C:\&gt; {text}
      <span className={busy ? 'caret caret-steady' : 'caret'} />
    </p>
  )
}
