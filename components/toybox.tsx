'use client'

import { useMemo, useState } from 'react'

import { CommandLine, Head } from '@/components/era-chrome'
import { useEra } from '@/components/era-provider'
import type { Era } from '@/lib/era'

const COLS = 12
const ROWS = 7
const EMPTY = -1

const TOOLS: Record<Era, { marks: string[]; names: string[] }> = {
  early: { marks: ['·', '+', '*', '#'], names: ['dot', 'cross', 'star', 'block'] },
  retro: { marks: ['', '', '', ''], names: ['navy', 'teal', 'yellow', 'fuchsia'] },
  modern: { marks: ['', '', '', ''], names: ['violet', 'cyan', 'coral', 'lime'] },
}

export default function Toybox() {
  const { era } = useEra()
  const [cells, setCells] = useState<number[]>(() => Array(COLS * ROWS).fill(EMPTY))
  const [tool, setTool] = useState(0)
  const kit = TOOLS[era]

  const occupied = useMemo(() => cells.filter((cell) => cell !== EMPTY).length, [cells])
  const paint = (index: number) => setCells((current) => current.map((cell, at) => at === index ? (cell === tool ? EMPTY : tool) : cell))
  const clear = () => setCells(Array(COLS * ROWS).fill(EMPTY))
  const surprise = () => setCells((current) => current.map(() => Math.random() > 0.72 ? Math.floor(Math.random() * 4) : EMPTY))

  return (
    <div className="play-page page page-toybox w-full max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="panel play-panel">
        <Head name="TOYBOX" />
        <div className="console">
          <CommandLine command="toybox" />
          <h1 className="page-title">Toybox</h1>
          <p className="play-intro">Make a tiny thing. There is no save button and therefore no pressure.</p>

          <div className="toy-tools" aria-label="Drawing tools">
            {kit.names.map((name, index) => (
              <button key={name} type="button" className={tool === index ? 'is-on' : ''} onClick={() => setTool(index)} aria-pressed={tool === index}>
                <i className={`toy-swatch swatch-${index}`}>{kit.marks[index]}</i><span>{name}</span>
              </button>
            ))}
          </div>

          <div className="toy-canvas" role="grid" aria-label="A twelve by seven drawing surface">
            {cells.map((cell, index) => (
              <button key={index} type="button" role="gridcell" aria-label={`Cell ${index + 1}`} className={cell === EMPTY ? '' : `mark-${cell}`} onClick={() => paint(index)}>
                {cell === EMPTY ? '' : kit.marks[cell]}
              </button>
            ))}
          </div>

          <div className="toy-actions">
            <button type="button" className="btn" onClick={clear}>Clear</button>
            <button type="button" className="btn" onClick={surprise}>Surprise me</button>
            <output>{occupied} marks</output>
          </div>
        </div>
      </div>
    </div>
  )
}
