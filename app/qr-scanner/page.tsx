import type { Metadata } from 'next'
import { QrScanner } from '@/components/scanners/qr-scanner'

export const metadata: Metadata = {
  title: 'QR Scanner',
  description: 'Decode a QR code in your browser and check where the link leads before you open it.',
}

export default function QrScannerPage() {
  return <QrScanner />
}
