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
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <div className="max-w-5xl mx-auto px-4 py-12">
        {/* Header with professional headshot */}
        <div className="flex flex-col md:flex-row items-center mb-12">
          <Image
            src="/portrait.png"
            alt="Mason Dill"
            width={300}
            height={300}
            className="rounded-full shadow-lg border-4 border-primary mb-6 md:mb-0 md:mr-8 transition-transform duration-300 hover:scale-105"
          />
          <div>
            <h1 className="text-4xl font-bold mb-2">Mason Dill</h1>
            <p className="text-xl text-muted-foreground">
              Test Automation Engineer at Anduril Industries
            </p>
            <p className="text-lg text-muted-foreground">Costa Mesa, CA</p>
          </div>
        </div>

        {/* Main Content */}
        <Card className="mb-12">
          <CardContent className="p-6">
            <div className="grid gap-6 text-lg">
              <p>
                I&apos;m a test automation engineer at Anduril Industries, working on drones. I
                build the systems that verify hardware before it ships: instrument racks, test
                fixtures, device drivers, and the automated sequences that run on the manufacturing
                floor. The assemblies I cover include flight controllers, power distribution,
                battery management, and RF hardware.
              </p>
              <p>
                I came to test from hardware design. Before this I designed circuit boards and wrote
                bare-metal firmware for industrial radio control systems. That background is why I
                work with electrical engineers during design review rather than after it: test
                points, coverage, and design for testability get settled while the schematic is
                still cheap to change.
              </p>
              <p>
                The work I find most interesting sits at the boundary between hardware and software.
                Board bring-up, hardware-in-the-loop testing, and instrument automation. More
                broadly I follow embedded systems, computer architecture, RF, and signal processing,
                and I&apos;m a licensed amateur radio operator.
              </p>
              <p>
                I believe that creating things and mastering skills are the most fulfilling pursuits
                in life. Learning is a lifelong journey, and knowledge should be accessible to
                everyone. In all domains, passion surpasses talent.
              </p>
              <p>
                Away from engineering I play guitar and spend time outdoors.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Projects Section */}
        <Card className="mb-12 overflow-hidden">
          <CardContent className="p-6">
            <h2 className="text-2xl font-bold mb-4">More Projects</h2>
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
        <Card className="bg-primary text-primary-foreground mb-12">
          <CardContent className="p-6">
            <h2 className="text-2xl font-bold mb-4">Let&apos;s Connect!</h2>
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
