'use client'

import { useEffect, useState } from 'react'

import type { Era } from '@/lib/era'
import { SHELL } from '@/lib/era'

// Things half-started and thought better of. They are chrome, not prose: the
// point is the hesitation, not any particular line. Each era gets the shell it
// would actually have had, and the same jobs turn up in all three -- list a
// directory, print a file, open an editor, reach for the network -- spelled
// the way that era spelled them. Order does not matter; they are dealt from a
// shuffled deck below.
const DRAFTS: Record<Era, string[]> = {
  early: [
    'ls',
    'cat plans.txt',
    'ed notes.txt',
    'man sh',
    'who',
    'finger mason',
    'mail',
    'pwd',
    'chmod 755 .',
    'df',
    'grep -r "why" .',
    'telnet dill.digital 80',
    'ftp dill.digital',
    'ping dill.digital',
  ],
  retro: [
    'dir /w',
    'type plans.txt',
    'edit autoexec.bat',
    'cls',
    'ver',
    'mem /c',
    'chkdsk',
    'tree',
    'format c:',
    'win',
    'ping dill.digital',
    'tracert dill.digital',
    'telnet dill.digital 80',
    'ftp dill.digital',
    'nslookup dill.digital',
  ],
  modern: [
    'ls -la',
    'bat plans.txt',
    'nvim notes.md',
    'git switch -c',
    'rg "why"',
    'brew upgrade',
    'open -a Safari',
    'pbcopy < notes.md',
    'htop',
    'df -h',
    'curl -sI dill.digital',
    'dig dill.digital',
    'ssh mason@dill.digital',
    'ping -c 3 dill.digital',
  ],
  parallax: [
    'open field.space',
    'trace reflections',
    'sample turbulence',
    'render --depth 4',
    'watch rain',
    'measure pointer.vec',
    'curl -sI dill.digital',
    'git status --short',
  ],
}

// Identical in every era on purpose. They are the easter egg, and an easter
// egg that changes with the decade is not the same joke.
const CONSTANTS = ['claude', 'opencode', 'codex']

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const between = (a: number, b: number) => a + Math.random() * (b - a)

// Fisher-Yates.
function shuffle(deck: string[]) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function PromptTyper({ era }: { era: Era }) {
  const [text, setText] = useState('')
  // A real terminal stops blinking while it is being typed into. Holding the
  // caret steady during a burst is most of what sells this as someone at a
  // keyboard rather than an animation on a loop.
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false
    const lines = [...DRAFTS[era], ...CONSTANTS]

    // Dealt from a shuffled deck rather than drawn at random each time, the
    // way the scry labels are: every line appears once before any repeats, and
    // no two consecutive attempts are the same.
    const deck: string[] = []
    const draw = () => {
      if (deck.length === 0) deck.push(...shuffle([...lines]))
      return deck.pop() as string
    }

    const run = async () => {
      await sleep(1400)

      while (!cancelled) {
        const line = draw()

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
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [era])

  return (
    <p className="prompt" aria-hidden="true">
      {SHELL[era].prompt} {text}
      <span className={busy ? 'caret caret-steady' : 'caret'} />
    </p>
  )
}
