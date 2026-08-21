import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { ArrowRight, Code } from 'lucide-react'

import { PromptTyper } from '@/components/prompt-typer'

export const metadata: Metadata = {
  title: 'About',
}

function TitleBar({ name }: { name: string }) {
  return (
    <div className="titlebar">
      <span>{name}</span>
      <span className="titlebar-buttons" aria-hidden="true">
        <span>_</span>
        <span>□</span>
        <span>✕</span>
      </span>
    </div>
  )
}

// A section of the file, announced by the shell rather than by whitespace.
// The filenames are chrome: they name the paragraph without adding prose to it.
function Listing({ file, children }: { file: string; children: ReactNode }) {
  return (
    <div>
      <p className="prompt mb-2">C:\&gt; type {file}</p>
      <p>{children}</p>
    </div>
  )
}

export default function About() {
  return (
    <div className="beige desktop min-h-screen min-h-dvh">
      <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
        {/* Header: the portrait in a viewer, the details in a properties sheet */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 mb-8 md:mb-12">
          <div className="case md:w-[268px] md:shrink-0">
            <TitleBar name="MASON.BMP" />
            <div className="p-1">
              <div className="frame-inset">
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

          <div className="case flex-1">
            <TitleBar name="PROPERTIES" />
            <div className="win-body">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Mason Dill</h1>
              <hr className="win-rule" />
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs sm:text-sm leading-relaxed">
                <dt className="win-label">Title</dt>
                <dd>Test Automation Engineer at Anduril Industries</dd>
                <dt className="win-label">Location</dt>
                <dd>Costa Mesa, CA</dd>
              </dl>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="case mb-8 sm:mb-12">
          <TitleBar name="ABOUT.TXT" />
          <div className="screen">
            <div className="grid gap-6 max-w-[70ch] text-[0.95rem] sm:text-[1.02rem] leading-[1.75]">
              <Listing file="about.txt">
                I decided early on that the computer was the most interesting thing in the house.
                The &lsquo;boring&rsquo; beige box. I had no idea how it worked, which was most of
                the appeal. It did exactly what you asked, as long as you asked in exactly the right
                way. <span className="inv">That seemed like a puzzle worth a childhood.</span>
              </Listing>
              <Listing file="work.txt">
                Hi, I&apos;m Mason, a test automation engineer at Anduril, building and running the
                systems that verify drone hardware works before it ships. The same rigs usually start much
                earlier than the line does, on a bench somewhere, bringing up the first prototype of{' '}
                a board nobody has powered on yet. I am passionate about what I build, which prompted me to move across the country to work alongside
                likeminded people.
              </Listing>
              <Listing file="design.txt">
                Most of what I know, I learned by designing things. Before test engineering, I spent
                several years laying out circuit boards and writing firmware for industrial radio
                control systems. That history shapes how I approach test now. If you know how a
                board came together, you know where it is likely to come apart. It also makes me
                eager to find problems while they are still cheap, on the schematic rather than
                on the bench, where a mistake costs a mouse click instead of a respin.
              </Listing>
              <Listing file="interests.txt">
                Whether at work or on my own time, I find myself always coming back to RF,
                firmware, and electronics. However, my interests also encompass embedded systems, computer architecture, telecommunications, signal
                processing, and unconventional computing. I also spend some time practicing full
                stack development to stay on top of my skills, this site included.
              </Listing>
              <Listing file="offline.txt">
                Away from a bench I&apos;m usually outside. I grew up in the Scouts and never quite
                lost the habit. I play guitar, not especially well, but often enough that it&apos;s
                going somewhere. Taking something apart is still how I learn it, electronic or
                not.
              </Listing>
              <Listing file="readme.txt">
                I believe that creating things and mastering skills are the most fulfilling pursuits
                in life. Learning is a lifelong journey, and knowledge should be accessible to
                everyone. In all domains, passion surpasses talent.
              </Listing>
              <PromptTyper />
            </div>
          </div>
        </div>

        {/* Projects Section */}
        <div className="case mb-8 sm:mb-12">
          <TitleBar name="PROJECTS" />
          <div className="win-body">
            <h2 className="text-base sm:text-lg font-bold mb-3">More Projects</h2>
            <p className="mb-5 text-sm sm:text-[0.95rem] leading-relaxed max-w-[64ch]">
              Personal work, mostly embedded and low-level: emulators, protocols, and firmware for
              hardware I have on the bench.
            </p>
            <Link href="/projects" className="win-btn">
              View My Projects
              <Code className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Contact Me Section */}
        <div className="case mb-8 sm:mb-12">
          <TitleBar name="CONNECT" />
          <div className="win-body">
            <h2 className="text-base sm:text-lg font-bold mb-3">Let&apos;s Connect!</h2>
            <p className="mb-5 text-sm sm:text-[0.95rem] leading-relaxed max-w-[64ch]">
              I&apos;m always interested in new employment opportunities and eager to connect with
              others who share similar interests. Don&apos;t hesitate to reach out!
            </p>
            <Link href="/contact" className="win-btn">
              Contact Me
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
