import type { Metadata } from 'next'
import { UrlChecker } from '@/components/scanners/url-checker'

export const metadata: Metadata = {
  title: 'URL Checker',
  description: 'Inspect a web address for phishing red flags: encryption, lookalike domains, shorteners and more.',
}

export default function UrlCheckerPage() {
  return <UrlChecker />
}
