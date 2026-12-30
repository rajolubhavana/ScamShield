import { analyzeDemo } from './detection'
import { truncate } from './format'
import type { AppSettings, MessageSource, ScanRecord, ScanType } from './types'

/* ------------------------------------------------------------------ */
/* Clearly-labelled demonstration data                                 */
/* ------------------------------------------------------------------ */

export const DEMO_NOTICE =
  'Demonstration environment — analyses use transparent rule checks on this device, not machine-learning predictions or live threat feeds.'

export const DEFAULT_SETTINGS: AppSettings = {
  profile: {
    name: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    role: 'Security Analyst',
  },
  preferences: {
    autoSaveScans: true,
    emailAlerts: true,
    showDemoBanners: true,
  },
}

export interface MessageSample {
  id: string
  label: string
  source: MessageSource
  text: string
}

export const MESSAGE_SAMPLES: MessageSample[] = [
  {
    id: 'delivery-fee',
    label: 'Parcel fee text',
    source: 'sms',
    text: 'USPS: Your parcel could not be delivered because the address is incomplete. A $1.99 redelivery fee is required. Pay now within 24 hours or your package will be returned to sender: http://usps-redelivery.top/pay',
  },
  {
    id: 'bank-alert',
    label: 'Bank alert email',
    source: 'email',
    text: 'Dear customer,\n\nWe detected unusual activity on your account. To avoid suspension, verify your identity within 24 hours at http://secure-bank-verify.top/login or call +1 888 555 0199.\n\nSecurity Team',
  },
  {
    id: 'gift-card',
    label: 'Gift card WhatsApp',
    source: 'whatsapp',
    text: 'Congratulations! You have won a $500 gift card from our loyalty survey. Claim your reward now: https://bit.ly/3xRewardClaim',
  },
  {
    id: 'family-emergency',
    label: '“New number” message',
    source: 'whatsapp',
    text: 'Hi Mum, this is my new number. I lost my phone and need to pay a bill urgently — can you send £240? I will pay you back tomorrow.',
  },
  {
    id: 'lunch',
    label: 'Everyday message',
    source: 'whatsapp',
    text: 'Hey! Are we still on for lunch at 12:30? I booked the table by the window. See you there!',
  },
]

export interface UrlSample {
  id: string
  label: string
  url: string
}

export const URL_SAMPLES: UrlSample[] = [
  { id: 'official', label: 'Official sign-in page', url: 'https://www.paypal.com/signin' },
  { id: 'shortener', label: 'Shortened link', url: 'https://bit.ly/3xRewardClaim' },
  { id: 'lookalike', label: 'Lookalike domain', url: 'http://paypal-account-verify.top/login' },
  { id: 'gov', label: 'Government advisory', url: 'https://www.cisa.gov/secure-our-world' },
]

export interface ImageSample {
  id: string
  label: string
  src: string
  hint: string
}

export const QR_SAMPLES: ImageSample[] = [
  {
    id: 'qr-phishing',
    label: 'Parcel fee QR',
    src: '/samples/qr-sample-phishing.png',
    hint: 'Encodes a lookalike delivery-fee link',
  },
  {
    id: 'qr-safe',
    label: 'Safety advisory QR',
    src: '/samples/qr-sample-safe.png',
    hint: 'Encodes a government advisory page',
  },
]

export const SCREENSHOT_SAMPLES: ImageSample[] = [
  {
    id: 'shot-scam',
    label: 'Delivery fee text',
    src: '/samples/screenshot-scam.png',
    hint: 'A text asking for a $1.99 redelivery fee',
  },
  {
    id: 'shot-legit',
    label: 'Lunch plans',
    src: '/samples/screenshot-legit.png',
    hint: 'An ordinary message from a friend',
  },
]

/* ------------------------------------------------------------------ */
/* Seeded scan history (built by running the demo rules on samples)    */
/* ------------------------------------------------------------------ */

const HISTORY_SEEDS: { minutesAgo: number; type: ScanType; source?: MessageSource; content: string }[] = [
  {
    minutesAgo: 18,
    type: 'message',
    source: 'sms',
    content:
      'USPS: Your parcel is held at our depot due to an unpaid shipping fee of $2.15. Pay now within 24 hours at http://usps-redelivery.top/pay or your package will be returned to sender.',
  },
  { minutesAgo: 74, type: 'url', content: 'https://www.cisa.gov/secure-our-world' },
  { minutesAgo: 190, type: 'qr', content: 'http://usps-redelivery.top/pay?id=8842' },
  {
    minutesAgo: 320,
    type: 'message',
    source: 'whatsapp',
    content: 'Hi Mum, this is my new number. I lost my phone and need to pay a bill urgently — can you send £240? I will pay you back tomorrow.',
  },
  {
    minutesAgo: 640,
    type: 'screenshot',
    content:
      'Your mailbox has been deactivated. Verify your account within 24 hours to restore access: http://mail-secure-verify.top/login',
  },
  {
    minutesAgo: 1290,
    type: 'message',
    source: 'email',
    content: 'Congratulations! You have won a $500 gift card from our customer survey. Claim your reward now: https://bit.ly/3xRewardClaim',
  },
  { minutesAgo: 2080, type: 'url', content: 'https://www.paypal.com/signin' },
  { minutesAgo: 4320, type: 'message', source: 'whatsapp', content: 'Hey! Are we still on for lunch at 12:30? I booked the table by the window.' },
  { minutesAgo: 6880, type: 'url', content: 'http://paypal-account-verify.top/login' },
  {
    minutesAgo: 11800,
    type: 'message',
    source: 'sms',
    content: 'You have a pending refund of $84.20 from your recent purchase. Reply YES to claim your refund.',
  },
]

export function buildDemoScans(now = Date.now()): ScanRecord[] {
  return HISTORY_SEEDS.map((seed, index) => {
    const createdAt = new Date(now - seed.minutesAgo * 60_000).toISOString()
    const result = analyzeDemo(seed.type, seed.content, seed.source)
    return {
      id: `demo-${index + 1}`,
      type: seed.type,
      preview: truncate(seed.content, 96),
      source: seed.source,
      verdict: result.verdict,
      riskLevel: result.riskLevel,
      score: result.score,
      classification: result.classification,
      createdAt,
      engine: result.engine,
      summary: result.summary,
      indicators: result.indicators.slice(0, 8),
    }
  })
}

/* ------------------------------------------------------------------ */
/* Safety Assistant                                                    */
/* ------------------------------------------------------------------ */

export const SUGGESTED_QUESTIONS = [
  'How do I spot a phishing text message?',
  'I clicked a suspicious link — what should I do now?',
  'Is it safe to share a one-time verification code?',
  'How can I tell if a website is fake?',
  'What should I do if I sent money to a scammer?',
  'How do I check whether a QR code is safe?',
]

export const ASSISTANT_PLAYBOOK: { title: string; body: string }[] = [
  {
    title: 'Pause before you click',
    body: 'Urgency, threats and prizes are the most common pressure tactics. Legitimate organisations give you time.',
  },
  {
    title: 'If you already clicked',
    body: 'Disconnect from the page, change any password you entered and enable two-factor authentication.',
  },
  {
    title: 'If you sent money',
    body: 'Call your bank immediately using the number on your card — fast reporting improves recovery chances.',
  },
  {
    title: 'Report it',
    body: 'Report scams to your local fraud authority and to the platform the message arrived on.',
  },
]

/* ------------------------------------------------------------------ */
/* Scam Alert Map (demonstration dataset)                              */
/* ------------------------------------------------------------------ */

export const SCAM_CATEGORIES = [
  { id: 'phishing', label: 'Phishing links', swatchClass: 'bg-chart-1', colorVar: 'var(--chart-1)' },
  { id: 'delivery', label: 'Fake deliveries', swatchClass: 'bg-chart-2', colorVar: 'var(--chart-2)' },
  { id: 'investment', label: 'Investment scams', swatchClass: 'bg-chart-3', colorVar: 'var(--chart-3)' },
  { id: 'jobs', label: 'Job offer scams', swatchClass: 'bg-chart-4', colorVar: 'var(--chart-4)' },
  { id: 'tech', label: 'Tech support', swatchClass: 'bg-chart-5', colorVar: 'var(--chart-5)' },
] as const

export type ScamCategoryId = (typeof SCAM_CATEGORIES)[number]['id']

export interface Hotspot {
  id: string
  city: string
  country: string
  coordinates: [number, number]
  reports: Record<ScamCategoryId, number>
  trend: number
}

export const HOTSPOTS: Hotspot[] = [
  { id: 'london', city: 'London', country: 'United Kingdom', coordinates: [-0.1276, 51.5072], reports: { phishing: 48, delivery: 64, investment: 22, jobs: 18, tech: 12 }, trend: 8 },
  { id: 'new-york', city: 'New York', country: 'United States', coordinates: [-74.006, 40.7128], reports: { phishing: 57, delivery: 38, investment: 30, jobs: 16, tech: 21 }, trend: 5 },
  { id: 'toronto', city: 'Toronto', country: 'Canada', coordinates: [-79.3832, 43.6532], reports: { phishing: 26, delivery: 33, investment: 11, jobs: 9, tech: 7 }, trend: 3 },
  { id: 'sydney', city: 'Sydney', country: 'Australia', coordinates: [151.2093, -33.8688], reports: { phishing: 21, delivery: 28, investment: 12, jobs: 7, tech: 6 }, trend: -2 },
  { id: 'mumbai', city: 'Mumbai', country: 'India', coordinates: [72.8777, 19.076], reports: { phishing: 34, delivery: 19, investment: 36, jobs: 41, tech: 25 }, trend: 12 },
  { id: 'lagos', city: 'Lagos', country: 'Nigeria', coordinates: [3.3792, 6.5244], reports: { phishing: 22, delivery: 9, investment: 44, jobs: 26, tech: 6 }, trend: 9 },
  { id: 'sao-paulo', city: 'São Paulo', country: 'Brazil', coordinates: [-46.6333, -23.5505], reports: { phishing: 31, delivery: 24, investment: 18, jobs: 14, tech: 11 }, trend: 6 },
  { id: 'berlin', city: 'Berlin', country: 'Germany', coordinates: [13.405, 52.52], reports: { phishing: 24, delivery: 27, investment: 9, jobs: 8, tech: 5 }, trend: -1 },
  { id: 'paris', city: 'Paris', country: 'France', coordinates: [2.3522, 48.8566], reports: { phishing: 22, delivery: 25, investment: 10, jobs: 9, tech: 6 }, trend: 2 },
  { id: 'singapore', city: 'Singapore', country: 'Singapore', coordinates: [103.8198, 1.3521], reports: { phishing: 19, delivery: 15, investment: 21, jobs: 12, tech: 14 }, trend: 4 },
  { id: 'tokyo', city: 'Tokyo', country: 'Japan', coordinates: [139.6917, 35.6895], reports: { phishing: 14, delivery: 17, investment: 8, jobs: 6, tech: 9 }, trend: -3 },
  { id: 'dubai', city: 'Dubai', country: 'United Arab Emirates', coordinates: [55.2708, 25.2048], reports: { phishing: 18, delivery: 14, investment: 27, jobs: 19, tech: 8 }, trend: 7 },
  { id: 'johannesburg', city: 'Johannesburg', country: 'South Africa', coordinates: [28.0473, -26.2041], reports: { phishing: 17, delivery: 11, investment: 23, jobs: 21, tech: 5 }, trend: 6 },
  { id: 'mexico-city', city: 'Mexico City', country: 'Mexico', coordinates: [-99.1332, 19.4326], reports: { phishing: 25, delivery: 18, investment: 14, jobs: 16, tech: 9 }, trend: 5 },
  { id: 'manila', city: 'Manila', country: 'Philippines', coordinates: [120.9842, 14.5995], reports: { phishing: 23, delivery: 16, investment: 19, jobs: 29, tech: 17 }, trend: 11 },
  { id: 'jakarta', city: 'Jakarta', country: 'Indonesia', coordinates: [106.8456, -6.2088], reports: { phishing: 20, delivery: 14, investment: 17, jobs: 22, tech: 8 }, trend: 8 },
  { id: 'madrid', city: 'Madrid', country: 'Spain', coordinates: [-3.7038, 40.4168], reports: { phishing: 16, delivery: 19, investment: 8, jobs: 7, tech: 4 }, trend: 1 },
  { id: 'amsterdam', city: 'Amsterdam', country: 'Netherlands', coordinates: [4.9041, 52.3676], reports: { phishing: 15, delivery: 18, investment: 9, jobs: 8, tech: 5 }, trend: 2 },
]

export function hotspotTotal(hotspot: Hotspot, category: ScamCategoryId | 'all'): number {
  if (category === 'all') {
    return Object.values(hotspot.reports).reduce((total, value) => total + value, 0)
  }
  return hotspot.reports[category]
}

export function dominantCategory(hotspot: Hotspot): ScamCategoryId {
  return (Object.entries(hotspot.reports) as [ScamCategoryId, number][]).reduce((best, entry) =>
    entry[1] > best[1] ? entry : best,
  )[0]
}

export function categoryMeta(id: ScamCategoryId) {
  return SCAM_CATEGORIES.find((category) => category.id === id) ?? SCAM_CATEGORIES[0]
}
