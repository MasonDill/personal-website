'use client'

import { useMemo, useState } from 'react'

import { CommandLine, Head } from '@/components/era-chrome'
import { useEra } from '@/components/era-provider'
import type { Era } from '@/lib/era'

const TRANSMISSIONS: Record<Era, { frequency: number; title: string; body: string }[]> = {
  early: [
    { frequency: 18, title: 'LUNAR RELAY', body: 'A machine is most interesting just before it works.' },
    { frequency: 51, title: 'BENCH CHANNEL', body: 'Continuity good. Curiosity nominal. Coffee low.' },
    { frequency: 84, title: 'PACKET 84', body: 'The shortest path between two ideas is usually a prototype.' },
  ],
  retro: [
    { frequency: 18, title: 'README.TXT', body: 'If found, return this floppy to the person nearest the soldering iron.' },
    { frequency: 51, title: 'MASON.WAV', body: 'You have discovered the startup sound nobody asked for.' },
    { frequency: 84, title: 'SECRET.BMP', body: 'It is teal all the way down.' },
  ],
  modern: [
    { frequency: 18, title: 'Orbit', body: 'A small idea with enough velocity becomes a project.' },
    { frequency: 51, title: 'Pulse', body: 'Somewhere, a test fixture has just prevented a very expensive surprise.' },
    { frequency: 84, title: 'Drift', body: 'You found the quiet frequency. Stay as long as you like.' },
  ],
}

export default function Signals() {
  const { era } = useEra()
  const [frequency, setFrequency] = useState(36)
  const [found, setFound] = useState<number[]>([])
  const signals = TRANSMISSIONS[era]
  const locked = signals.find((signal) => Math.abs(signal.frequency - frequency) <= 3)
  const strength = locked ? 1 - Math.abs(locked.frequency - frequency) / 4 : 0

  const noise = useMemo(
    () => Array.from({ length: 17 }, (_, index) => ((index * 37 + frequency * 11) % 82) + 9),
    [frequency],
  )

  const tune = (value: number) => {
    setFrequency(value)
    const hit = signals.find((signal) => Math.abs(signal.frequency - value) <= 3)
    if (hit) setFound((current) => (current.includes(hit.frequency) ? current : [...current, hit.frequency]))
  }

  return (
    <div className="play-page page page-signals w-full max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="panel play-panel">
        <Head name="SIGNALS" />
        <div className="console">
          <CommandLine command="signals" />
          <h1 className="page-title">Signals</h1>
          <p className="play-intro">There are three transmissions hiding in the band. Tune slowly.</p>

          <div className="signal-scope" style={{ '--signal-strength': strength } as React.CSSProperties}>
            <div className="signal-noise" aria-hidden="true">
              {noise.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
            </div>
            <output className={`signal-readout ${locked ? 'is-locked' : ''}`} aria-live="polite">
              <span>{frequency.toString().padStart(3, '0')}.0</span>
              <strong>{locked ? locked.title : 'NO CARRIER'}</strong>
            </output>
          </div>

          <label className="signal-tuner">
            <span>frequency</span>
            <input type="range" min="0" max="100" value={frequency} onChange={(event) => tune(Number(event.target.value))} />
          </label>

          <div className="signal-message" aria-live="polite">
            {locked ? <p>{locked.body}</p> : <p>Move through the static until the machine answers.</p>}
          </div>
          <p className="signal-progress">acquired: {found.length}/3 {found.map((item) => <i key={item} />)}</p>
        </div>
      </div>
    </div>
  )
}
