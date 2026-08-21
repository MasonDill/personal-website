'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Code } from 'lucide-react'

import { PromptTyper } from '@/components/prompt-typer'
import { ERAS, ERA_CLASS, SHELL, type Era } from '@/lib/era'

const STORAGE_KEY = 'about-era'

function Head({ name }: { name: string }) {
  return (
    <div className="panel-head">
      <span>{name}</span>
      {/* Chrome in 1997, traffic lights today, gone in 1994. Same markup. */}
      <span className="panel-controls" aria-hidden="true">
        <span>_</span>
        <span>□</span>
        <span>✕</span>
      </span>
    </div>
  )
}

// A section of the file, announced by the shell rather than by whitespace.
// The filenames are chrome: they name the paragraph without adding prose to it.
function Listing({ era, file, children }: { era: Era; file: string; children: ReactNode }) {
  return (
    <div>
      <p className="prompt mb-2">
        {SHELL[era].prompt} {SHELL[era].read} {file}
      </p>
      <p>{children}</p>
    </div>
  )
}

// How long each era is held during the opening run.
const TOUR_STEP_MS = 950

export function AboutPage() {
  // Starts at the oldest, which is also what the server renders, so the markup
  // it sent and the markup React expects agree without a guess about storage.
  const [era, setEra] = useState<Era>('early')
  // Set the moment the visitor touches the slider. The opening run is an
  // advertisement for a control they have now found on their own, so it gets
  // out of the way rather than fighting them for it.
  const taken = useRef(false)

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    // Where the run ends: whatever they last chose, or the newest era. Their
    // choice is the destination rather than a reason to skip the run -- the
    // sweep is how anyone learns the slider is there, and it has to survive
    // arriving from another page.
    const saidIndex = saved ? ERAS.indexOf(saved as Era) : -1
    const target = saidIndex >= 0 ? saidIndex : ERAS.length - 1

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setEra(ERAS[target])
      return
    }

    // Walk the slider from oldest up to that era so it is obvious the page can
    // be dated, and that the thing in the corner is what does it.
    const timers = ERAS.slice(1, target + 1).map((next, i) =>
      window.setTimeout(
        () => {
          if (!taken.current) setEra(next)
        },
        TOUR_STEP_MS * (i + 1),
      ),
    )

    return () => timers.forEach(clearTimeout)
  }, [])

  const travel = (next: Era) => {
    taken.current = true
    setEra(next)
    window.localStorage.setItem(STORAGE_KEY, next)
  }

  return (
    <div className={`era ${ERA_CLASS[era]}`}>
      <div className="era-page min-h-screen min-h-dvh">
        <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 pb-28 md:pb-12">
          {/* The slider. Oldest on the left. On a phone it leaves the flow and
              sits on the bottom edge, so it stays reachable and stays visible
              while the page is being read; from md it returns to the corner. */}
          <div className="era-switch era-switch-bar fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 px-4 py-3 text-xs md:static md:mb-5 md:justify-end md:px-0 md:py-0">
            <label htmlFor="era" className="sr-only">
              Travel through time
            </label>
            <span aria-hidden="true">{SHELL[ERAS[0]].year}</span>
            <input
              id="era"
              type="range"
              min={0}
              max={ERAS.length - 1}
              step={1}
              value={ERAS.indexOf(era)}
              onChange={(e) => travel(ERAS[Number(e.target.value)])}
              aria-valuetext={`${SHELL[era].year}, ${SHELL[era].label}`}
            />
            <span aria-hidden="true">{SHELL[ERAS[ERAS.length - 1]].year}</span>
            <span className="w-16 tabular-nums" aria-hidden="true">
              {SHELL[era].label}
            </span>
          </div>

          {/* Header: the portrait in a viewer, the details in a properties sheet */}
          <div className="flex flex-col md:flex-row gap-4 md:gap-6 mb-8 md:mb-12">
            <div className="panel md:w-[268px] md:shrink-0">
              <Head name="MASON.BMP" />
              <div className="p-1">
                <div className="portrait-frame">
                  <Image
                    src="/portrait.png"
                    alt="Mason Dill"
                    width={300}
                    height={300}
                    className="block w-full h-auto"
                  />
                </div>
              </div>
            </div>

            <div className="panel flex-1">
              <Head name="PROPERTIES" />
              <div className="panel-body">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Mason Dill</h1>
                <hr className="field-rule" />
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs sm:text-sm leading-relaxed">
                  <dt className="field-label">Title</dt>
                  <dd>Test Automation Engineer at Anduril Industries</dd>
                  <dt className="field-label">Location</dt>
                  <dd>Costa Mesa, CA</dd>
                </dl>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="panel">
            <Head name="ABOUT.TXT" />
            <div className="console">
              <div className="grid gap-6 max-w-[70ch] text-[0.95rem] sm:text-[1.02rem] leading-[1.75]">
                <Listing era={era} file="about.txt">
                  I decided early on that the computer was the most interesting thing in the house.
                  The &lsquo;boring&rsquo; beige box. I had no idea how it worked, which was most of
                  the appeal. It did exactly what you asked, as long as you asked in exactly the right
                  way. <span className="mark">That seemed like a puzzle worth a childhood.</span>
                </Listing>
                <Listing era={era} file="work.txt">
                  Hi, I&apos;m Mason, a test automation engineer at Anduril, building and running the
                  systems that verify drone hardware works before it ships. The same rigs usually start much
                  earlier than the line does, on a bench somewhere, bringing up the first prototype of{' '}
                  a board nobody has powered on yet. I am passionate about what I build, which prompted me to move across the country to work alongside
                  likeminded people.
                </Listing>
                <Listing era={era} file="design.txt">
                  Most of what I know, I learned by designing things. Before test engineering, I spent
                  several years laying out circuit boards and writing firmware for industrial radio
                  control systems. That history shapes how I approach test now. If you know how a
                  board came together, you know where it is likely to come apart. It also makes me
                  eager to find problems while they are still cheap, on the schematic rather than
                  on the bench, where a mistake costs a mouse click instead of a respin.
                </Listing>
                <Listing era={era} file="interests.txt">
                  Whether at work or on my own time, I find myself always coming back to RF,
                  firmware, and electronics. However, my interests also encompass embedded systems, computer architecture, telecommunications, signal
                  processing, and unconventional computing. I also spend some time practicing full
                  stack development to stay on top of my skills, this site included.
                </Listing>
                <Listing era={era} file="offline.txt">
                  Away from a bench I&apos;m usually outside. I grew up in the Scouts and never quite
                  lost the habit. I play guitar, not especially well, but often enough that it&apos;s
                  going somewhere. Taking something apart is still how I learn it, electronic or
                  not.
                </Listing>
                <Listing era={era} file="readme.txt">
                  I believe that creating things and mastering skills are the most fulfilling pursuits
                  in life. Learning is a lifelong journey, and knowledge should be accessible to
                  everyone. In all domains, passion surpasses talent.
                </Listing>
                <PromptTyper era={era} />
              </div>
            </div>
          </div>

          {/* Projects Section */}
          <div className="panel">
            <Head name="PROJECTS" />
            <div className="panel-body">
              <h2 className="text-base sm:text-lg font-bold mb-3">More Projects</h2>
              <p className="mb-5 text-sm sm:text-[0.95rem] leading-relaxed max-w-[64ch]">
                Personal work, mostly embedded and low-level: emulators, protocols, and firmware for
                hardware I have on the bench.
              </p>
              <Link href="/projects" className="action">
                View My Projects
                <Code className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Contact Me Section */}
          <div className="panel">
            <Head name="CONNECT" />
            <div className="panel-body">
              <h2 className="text-base sm:text-lg font-bold mb-3">Let&apos;s Connect!</h2>
              <p className="mb-5 text-sm sm:text-[0.95rem] leading-relaxed max-w-[64ch]">
                I&apos;m always interested in new employment opportunities and eager to connect with
                others who share similar interests. Don&apos;t hesitate to reach out!
              </p>
              <Link href="/contact" className="action">
                Contact Me
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
