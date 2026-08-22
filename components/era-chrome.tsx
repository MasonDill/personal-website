'use client'

import type { ReactNode } from 'react'

import { useEra } from '@/components/era-provider'
import { COMMANDS, SHELL } from '@/lib/era'

/**
 * A panel's title bar. The three spans are chrome in 1994, traffic lights
 * today, and absent in 1969 -- the same markup in every era, which is the rule
 * the whole thing runs on: no era can say something another one does not.
 *
 * `shell` is passed only by the panel that is actually reading a file, where
 * the head names the file and then what is reading it.
 */
export function Head({ name, shell }: { name: string; shell?: string }) {
  return (
    <div className="panel-head">
      <span>
        {name}
        {shell && <span className="panel-head-shell"> | {shell}</span>}
      </span>
      <span className="panel-controls" aria-hidden="true">
        <span>_</span>
        <span>□</span>
        <span>✕</span>
      </span>
    </div>
  )
}

/** A command line, in the era's own shell, introducing what follows it. */
export function Prompt({ children }: { children: ReactNode }) {
  const { era } = useEra()
  return (
    <p className="prompt">
      {SHELL[era].prompt} {children}
    </p>
  )
}

/**
 * The command that opens a page, prompt and all. It resolves the era itself so
 * that a server-rendered page -- /photos exports metadata, so it has to stay
 * one -- can still announce itself in the era's own words.
 */
export function CommandLine({ command }: { command: keyof (typeof COMMANDS)['modern'] }) {
  const { era } = useEra()
  return (
    <p className="prompt">
      {SHELL[era].prompt} {COMMANDS[era][command]}
    </p>
  )
}
