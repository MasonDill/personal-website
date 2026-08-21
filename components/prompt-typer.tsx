'use client'

import { useEffect, useState } from 'react'

// Things half-started and thought better of. They are chrome, not prose: the
// point is the hesitation, not any particular line. Order does not matter --
// they are dealt from a shuffled deck below.
const DRAFTS = [
  'dir /w',
  'cd ~/projects',
  'cls',
  'ls ideas/',
  'ver',
  'make clean',
  'edit autoexec.bat',
  'git checkout -b',
  'mem /c',
  'vim notes.txt',
  'chkdsk',
  'claude',
  'tree',
  'opencode',
  'cat plans.txt',
  'codex',
  'ping dill.digital',
  'curl dill.digital',
  'nslookup dill.digital',
  'tracert dill.digital',
  'telnet dill.digital 80',
  'whois dill.digital',
  'ftp dill.digital',
  'ipconfig /all',
  'whoami',
  'grep -r "why" .',
  'format c:',
  'win',
]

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

export function PromptTyper() {
  const [text, setText] = useState('')
  // A real terminal stops blinking while it is being typed into. Holding the
  // caret steady during a burst is most of what sells this as someone at a
  // keyboard rather than an animation on a loop.
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false

    // Dealt from a shuffled deck rather than drawn at random each time, the
    // way the scry labels are: every line appears once before any repeats, and
    // no two consecutive attempts are the same.
    const deck: string[] = []
    const draw = () => {
      if (deck.length === 0) deck.push(...shuffle([...DRAFTS]))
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
  }, [])

  return (
    <p className="prompt" aria-hidden="true">
      C:\&gt; {text}
      <span className={busy ? 'caret caret-steady' : 'caret'} />
    </p>
  )
}
