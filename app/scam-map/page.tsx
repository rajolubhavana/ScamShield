import type { Metadata } from 'next'
import { ScamMap } from '@/components/map/scam-map'

export const metadata: Metadata = {
  title: 'Scam Alert Map',
  description: 'Explore demonstration scam report hotspots by category on an interactive world map.',
}

export default function ScamMapPage() {
  return <ScamMap />
}
