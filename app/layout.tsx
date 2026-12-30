import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { AppShell } from '@/components/layout/app-shell'
import { ScanStoreProvider } from '@/components/providers/scan-store'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono', display: 'swap' })

export const metadata: Metadata = {
  title: {
    default: 'ScamShield — AI-Powered Digital Fraud Detection',
    template: '%s · ScamShield',
  },
  description:
    'ScamShield helps you check suspicious messages, screenshots, QR codes and links for fraud signals, review scan history and learn how to stay safe online.',
  applicationName: 'ScamShield',
  generator: 'v0.app',
  keywords: ['scam detection', 'phishing protection', 'fraud detection', 'cybersecurity', 'QR code scanner', 'URL checker'],
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#070d1a',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`bg-background ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased">
        <ScanStoreProvider>
          <AppShell>{children}</AppShell>
        </ScanStoreProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
