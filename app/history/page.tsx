import type { Metadata } from 'next'
import { ScanHistory } from '@/components/history/scan-history'

export const metadata: Metadata = {
  title: 'Scan History',
  description: 'Search and filter every saved scan by type, date, prediction and risk level.',
}

export default function ScanHistoryPage() {
  return <ScanHistory />
}
