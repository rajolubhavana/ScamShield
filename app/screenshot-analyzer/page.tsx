import type { Metadata } from 'next'
import { ScreenshotAnalyzer } from '@/components/scanners/screenshot-analyzer'

export const metadata: Metadata = {
  title: 'Screenshot Analyzer',
  description: 'Extract text from a screenshot in your browser and check it for scam indicators.',
}

export default function ScreenshotAnalyzerPage() {
  return <ScreenshotAnalyzer />
}
