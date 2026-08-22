import type { Metadata } from 'next'

import TimeMachine from '@/components/time-machine'

export const metadata: Metadata = {
  title: 'Time Machine',
  description: 'One impossible incident, reconstructed by three different machines.',
}

export default function TimeMachinePage() {
  return <TimeMachine />
}
