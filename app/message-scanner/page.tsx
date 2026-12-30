import type { Metadata } from 'next'
import { MessageScanner } from '@/components/scanners/message-scanner'

export const metadata: Metadata = {
  title: 'Message Scanner',
description: 'Analyse SMS, WhatsApp and email messages using a trained machine learning model to identify potential scams.',}

export default function MessageScannerPage() {
  return <MessageScanner />
}
