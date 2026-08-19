import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowRight, Code } from 'lucide-react'

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export const metadata: Metadata = {
  title: 'About',
}

export default function About() {
  return (
    <div className="min-h-screen min-h-dvh bg-gradient-to-b from-background to-secondary/20">
      <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
        {/* Header with professional headshot */}
        <div className="flex flex-col md:flex-row items-center text-center md:text-left mb-8 md:mb-12">
          <Image
            src="/portrait.png"
            alt="Mason Dill"
            width={300}
            height={300}
            className="w-40 sm:w-56 md:w-[300px] h-auto rounded-full shadow-lg border-4 border-primary mb-6 md:mb-0 md:mr-8 transition-transform duration-300 hover:scale-105"
          />
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">Mason Dill</h1>
            <p className="text-lg sm:text-xl text-muted-foreground">
              Test Automation Engineer at Anduril Industries
            </p>
            <p className="text-lg text-muted-foreground">Costa Mesa, CA</p>
          </div>
        </div>

        {/* Main Content */}
        <Card className="mb-8 sm:mb-12">
          <CardContent className="p-5 sm:p-6">
            <div className="grid gap-6 text-base sm:text-lg">
              <p>
                I&apos;m a test automation engineer at Anduril, working on drones. I build and
                run the systems that verify hardware before it ships, from early prototypes through
                production. I moved across the country to work around people who care about what
                they are building.
              </p>
              <p>
                My background is in design. I spent several years designing circuit boards and
                writing bare-metal firmware for industrial radio control systems before I moved into
                test, and that is still how I approach a problem. It helps more than I expected it
                to. Knowing how a board went together tells you a lot about where it is going to
                fail, and it is always cheaper to fix something on the schematic than to work around
                it on the bench later.
              </p>
              <p>
                RF, firmware, and electronics are what I keep coming back to, at work and on my own
                time. Past that I follow embedded systems and computer architecture closely, and I
                stay interested in telecommunications and signal processing for a lot of the same
                reasons I like radio work. Unconventional computing is a longer-running curiosity.
                I also do enough full-stack development to stay useful at it, this site included.
              </p>
              <p>
                I believe that creating things and mastering skills are the most fulfilling pursuits
                in life. Learning is a lifelong journey, and knowledge should be accessible to
                everyone. In all domains, passion surpasses talent.
              </p>
              <p>
                Outside of work I ride my motorcycle, play guitar, and get outdoors as much as I
                can. California has been good for all of it.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Projects Section */}
        <Card className="mb-8 sm:mb-12 overflow-hidden">
          <CardContent className="p-5 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">More Projects</h2>
            <p className="mb-6">
              Personal work, mostly embedded and low-level: emulators, protocols, and firmware for
              hardware I have on the bench.
            </p>
            <Button asChild variant="default">
              <Link href="/projects" className="inline-flex items-center">
                View My Projects
                <Code className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Contact Me Section */}
        <Card className="bg-primary text-primary-foreground mb-8 sm:mb-12">
          <CardContent className="p-5 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">Let&apos;s Connect!</h2>
            <p className="mb-6">
              I&apos;m always interested in new employment opportunities and eager to connect with
              others who share similar interests. Don&apos;t hesitate to reach out!
            </p>
            <Button asChild variant="secondary">
              <Link href="/contact" className="inline-flex items-center">
                Contact Me
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
