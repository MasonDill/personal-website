import type { Metadata } from 'next'

import Signals from '@/components/signals'

export const metadata: Metadata = {
  title: 'Signals',
  description: 'Tune through three eras and find what is hiding in the noise.',
}

export default function SignalsPage() {
  return <Signals />
}
