'use client'

import { useEffect, useState } from 'react'

import { CommandLine, Head } from '@/components/era-chrome'
import { useEra } from '@/components/era-provider'
import type { Era } from '@/lib/era'

type Story = { heading: string; scenes: string[]; choices: [string, string][]; endings: [string, string] }

const STORIES: Record<Era, Story> = {
  early: {
    heading: 'UNSCHEDULED LINK / 03:17 UTC',
    scenes: ['The terminal prints a line nobody typed: ARE YOU RECEIVING?', 'A carrier tone rises beneath the fan. The cursor waits beside two impossible coordinates.', 'The reply arrives before your message finishes transmitting.'],
    choices: [['ANSWER', 'TRACE'], ['TRUST', 'VERIFY'], ['ARCHIVE', 'ERASE']],
    endings: ['The tape punches one final card: WE WERE HOPING YOU WOULD.', 'The carrier vanishes. On the desk is a printout dated tomorrow.'],
  },
  retro: {
    heading: 'TIME MACHINE caused a general protection fault',
    scenes: ['A dialog box insists the year is 2049. The taskbar clock agrees.', 'A new drive appears: FUTURE (A:). It contains exactly one file with your name on it.', 'Windows asks whether you would like to replace the present with the newer version.'],
    choices: [['OK', 'DETAILS'], ['OPEN', 'SCAN'], ['YES', 'CANCEL']],
    endings: ['Install complete. Changes will take effect after you restart reality.', 'You cancel safely. The floppy drive ejects a warm, blank disk.'],
  },
  modern: {
    heading: 'A memory from 11 minutes ahead',
    scenes: ['Your screen reflects a room that is almost—but not quite—this one.', 'A notification arrives from you: “Whatever you do, keep this window open.”', 'The progress ring reaches 99%. Outside the glass, time pauses to buffer.'],
    choices: [['LOOK CLOSER', 'DIM'], ['REPLY', 'IGNORE'], ['COMPLETE', 'PAUSE']],
    endings: ['For one second you remember both outcomes. You keep the kinder one.', 'The window closes. Eleven minutes later, you decide not to reopen it.'],
  },
}

export default function TimeMachine() {
  const { era } = useEra()
  const [step, setStep] = useState(0)
  const [path, setPath] = useState<number[]>([])
  const story = STORIES[era]

  useEffect(() => {
    setStep(0)
    setPath([])
  }, [era])

  const choose = (choice: number) => {
    setPath((current) => [...current, choice])
    setStep((current) => current + 1)
  }
  const reset = () => { setStep(0); setPath([]) }
  const ending = path.reduce((sum, choice) => sum + choice, 0) % 2

  return (
    <div className="play-page page page-time w-full max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="panel play-panel">
        <Head name="TIME MACHINE" />
        <div className="console">
          <CommandLine command="timeMachine" />
          <h1 className="page-title">Time Machine</h1>
          <div className="time-stage" aria-live="polite">
            <p className="time-index">{step < 3 ? `0${step + 1} / 03` : 'TRANSMISSION COMPLETE'}</p>
            <h2>{story.heading}</h2>
            <p>{step < 3 ? story.scenes[step] : story.endings[ending]}</p>
            <div className="time-choices">
              {step < 3 ? story.choices[step].map((choice, index) => (
                <button key={choice} type="button" className="btn" onClick={() => choose(index)}>{choice}</button>
              )) : <button type="button" className="btn" onClick={reset}>Run it again</button>}
            </div>
          </div>
          <ol className="time-trail" aria-label="Your decisions">
            {path.map((choice, index) => <li key={index}>{story.choices[index][choice]}</li>)}
          </ol>
        </div>
      </div>
    </div>
  )
}
