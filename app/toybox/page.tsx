import type { Metadata } from 'next'

import Toybox from '@/components/toybox'

export const metadata: Metadata = {
  title: 'Toybox',
  description: 'A tiny creative instrument that changes with the machine.',
}

export default function ToyboxPage() {
  return <Toybox />
}
