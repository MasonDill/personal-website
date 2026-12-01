import type { ReactNode } from 'react'

/*
 * Pieces the posts under /writing are built from. Every era draws the same
 * markup: the diagrams take their colours from `--dg-*` set per era in
 * globals.css, and the box kinds are told apart by line style as well as
 * colour, because 1969 has exactly one colour to work with.
 */

/** Something the post cannot say yet. Never published with one left in. */
export function Pending({ children }: { children: ReactNode }) {
  return (
    <aside className="post-pending">
      <strong>Pending:</strong> {children}
    </aside>
  )
}

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="post-figure">
      <div className="post-figure-scroll">{children}</div>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

type Kind = 'model' | 'code' | 'human' | 'io'

// Spelled out rather than built as `dg-${kind}`: Tailwind drops component
// rules whose class never appears literally in the source.
const KIND_CLASS: Record<Kind, string> = {
  model: 'dg-box dg-model',
  code: 'dg-box',
  human: 'dg-box dg-human',
  io: 'dg-box dg-io',
}

function Box({ x, y, w, h, kind }: { x: number; y: number; w: number; h: number; kind: Kind }) {
  return <rect x={x} y={y} width={w} height={h} rx="8" className={KIND_CLASS[kind]} />
}

function Arrowhead({ id }: { id: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" className="dg-head" />
      </marker>
    </defs>
  )
}

function Key({ y }: { y: number }) {
  const items: [number, Kind, string][] = [
    [24, 'model', 'Model (set per role)'],
    [190, 'code', 'Plain code'],
    [340, 'human', 'Human gate'],
    [500, 'io', 'Input and output'],
  ]
  return (
    <g>
      {items.map(([x, kind, label]) => (
        <g key={kind}>
          <rect x={x} y={y} width="14" height="14" rx="3" className={KIND_CLASS[kind]} />
          <text x={x + 22} y={y + 12} className="dg-body">
            {label}
          </text>
        </g>
      ))}
    </g>
  )
}

/** One part's path from the engineer's request to the library. */
export function Swimlane() {
  const W = 150
  const H = 60
  const box = (x: number, y: number, kind: Kind, name: string, l1: string, l2: string) => (
    <g>
      <Box x={x} y={y} w={W} h={H} kind={kind} />
      <text x={x + 12} y={y + 22} className="dg-name">{name}</text>
      <text x={x + 12} y={y + 38} className="dg-body">{l1}</text>
      <text x={x + 12} y={y + 52} className="dg-body">{l2}</text>
    </g>
  )
  return (
    <Figure caption="One part's path. BLOCKED goes back to the engineer; a correction rebuilds the part without another model call.">
      <svg viewBox="0 0 886 512" role="img" aria-label="One part, from request to library" className="dg">
        <Arrowhead id="swim-arrow" />
        <g className="dg-lane">
          <line x1="24" x2="862" y1="160" y2="160" />
          <line x1="24" x2="862" y1="264" y2="264" />
          <line x1="24" x2="862" y1="368" y2="368" />
        </g>
        <g className="dg-lane-name">
          <text x="24" y="76">Engineer, in Claude Code or OpenCode</text>
          <text x="24" y="180">ds2kicad CLI</text>
          <text x="24" y="284">Reviewer, on the pull request</text>
          <text x="24" y="388">Library repo</text>
        </g>
        <g className="dg-line">
          <path d="M174 116H271V190" markerEnd="url(#swim-arrow)" />
          <path d="M196 220H146V146" markerEnd="url(#swim-arrow)" />
          <path d="M346 220H368" markerEnd="url(#swim-arrow)" />
          <path d="M518 220H615V294" markerEnd="url(#swim-arrow)" />
          <path d="M540 324H443V250" markerEnd="url(#swim-arrow)" />
          <path d="M690 324H787V398" markerEnd="url(#swim-arrow)" />
        </g>
        {box(24, 86, 'io', 'Request', '/create-component:', 'datasheet, specs')}
        {box(196, 190, 'model', 'Read and check', 'two model reads,', 'code checks values')}
        {box(368, 190, 'code', 'Generate', 'record, symbol,', 'footprint, verdict')}
        {box(540, 294, 'human', 'Pull request', 'review page, CI,', 'flags resolved')}
        {box(712, 398, 'io', 'Merged', 'record, KiCad', 'files, provenance')}
        <g className="dg-body">
          <text x="140" y="240" textAnchor="end">BLOCKED</text>
          <text x="526" y="210">PASS / REVIEW</text>
          <text x="623" y="262">agent opens PR</text>
          <text x="534" y="342" textAnchor="end">override commits:</text>
          <text x="534" y="356" textAnchor="end">rebuild, no model call</text>
          <text x="698" y="316">approve, merge</text>
        </g>
        <Key y={476} />
      </svg>
    </Figure>
  )
}

/** The per-part pipeline and the maintenance loop under it. */
export function Pipeline() {
  const W = 320
  const H = 56
  const xl = 56
  const xr = 436
  const box = (x: number, y: number, kind: Kind, name: string, body: string) => (
    <g>
      <Box x={x} y={y} w={W} h={H} kind={kind} />
      <text x={x + 16} y={y + 24} className="dg-name">{name}</text>
      <text x={x + 16} y={y + 41} className="dg-body">{body}</text>
    </g>
  )
  return (
    <Figure caption="Per part, and the audit loop once a part is in the library. The model only ever reads; everything it reads is checked by code, and people make the two decisions that change the library.">
      <svg viewBox="0 0 812 656" role="img" aria-label="The model reads, code decides, people approve" className="dg">
        <Arrowhead id="pipe-arrow" />
        <g className="dg-line">
          <path d="M376 92H436" markerEnd="url(#pipe-arrow)" />
          <path d="M596 120V160" markerEnd="url(#pipe-arrow)" />
          <path d="M476 120V140H216V160" markerEnd="url(#pipe-arrow)" />
          <path d="M216 216V256" markerEnd="url(#pipe-arrow)" />
          <path d="M376 284H436" markerEnd="url(#pipe-arrow)" />
          <path d="M56 284H32V188H56" markerEnd="url(#pipe-arrow)" />
          <path d="M596 312V352" markerEnd="url(#pipe-arrow)" />
          <path d="M756 188H784V380H756" markerEnd="url(#pipe-arrow)" />
          <path d="M436 380H376" markerEnd="url(#pipe-arrow)" />
          <path d="M216 408V448" markerEnd="url(#pipe-arrow)" />
          <path d="M376 476H436" markerEnd="url(#pipe-arrow)" />
          <path d="M624 504V544" markerEnd="url(#pipe-arrow)" />
          <path d="M436 572H376" markerEnd="url(#pipe-arrow)" />
          <path d="M284 544V524H484V504" markerEnd="url(#pipe-arrow)" />
        </g>
        {box(xl, 64, 'io', 'Inputs', 'Datasheet, part number, rule set')}
        {box(xr, 64, 'code', 'Page triage', 'Keeps 6 to 12 of 40 to 110 pages')}
        {box(xl, 160, 'model', 'Read: Gemini 4 Argon', 'Pins, dimensions, parameters')}
        {box(xr, 160, 'model', 'Second read: GPT-6.1 Terra', 'Same pages, no shared context')}
        {box(xl, 256, 'code', 'Data checks', 'Evidence, pins, mechanics, units')}
        {box(xr, 256, 'code', 'Generators and naming', 'Built from the rule set')}
        {box(xl, 352, 'code', 'Verdict and review page', 'PASS, REVIEW or BLOCKED')}
        {box(xr, 352, 'code', 'Output checks', 'Spec rules, KLC, model diff')}
        {box(xl, 448, 'human', 'Reviewer approves', 'Named; part enters library')}
        {box(xr, 448, 'io', 'Library and provenance', 'KiCad files, datasheet hash')}
        {box(xl, 544, 'human', 'Owner merges fixes', 'Never applied automatically')}
        {box(xr, 544, 'code', 'Library audit', 'Rule set, hashes, duplicates')}
        <g className="dg-body">
          <text x="406" y="276" textAnchor="middle">pass</text>
          <text x="406" y="592" textAnchor="middle">fixes</text>
          <text x="20" y="236" textAnchor="middle" transform="rotate(-90 20 236)">fail: one repair turn</text>
          <text x="798" y="284" textAnchor="middle" transform="rotate(-90 798 284)">compare the two reads</text>
        </g>
        <Key y={624} />
      </svg>
    </Figure>
  )
}
