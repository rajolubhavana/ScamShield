import type {
  AnalysisResult,
  Indicator,
  IndicatorCategory,
  MessageSource,
  RiskLevel,
  ScanType,
  UrlCheck,
  Verdict,
} from './types'

/**
 * Transparent, deterministic demo rules used when no FastAPI backend is configured.
 * These are plain pattern checks and URL heuristics — not machine-learning predictions.
 */

const SUSPICIOUS_AT = 20
const MALICIOUS_AT = 50

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function verdictForScore(score: number): { verdict: Verdict; riskLevel: RiskLevel } {
  if (score >= MALICIOUS_AT) return { verdict: 'malicious', riskLevel: 'high' }
  if (score >= SUSPICIOUS_AT) return { verdict: 'suspicious', riskLevel: 'medium' }
  return { verdict: 'safe', riskLevel: 'low' }
}

function snippet(value: string, max = 72): string {
  const clean = value.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

/* ------------------------------------------------------------------ */
/* URL helpers                                                         */
/* ------------------------------------------------------------------ */

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi

export function extractUrls(text: string): string[] {
  const matches = text.match(URL_PATTERN) ?? []
  const found = new Set<string>()
  for (const raw of matches) {
    const cleaned = raw.replace(/[).,;:!?\]}"'`]+$/g, '')
    if (!cleaned) continue
    found.add(/^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`)
  }
  return [...found]
}

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'buff.ly',
  'shorturl.at',
  'ow.ly',
  'rebrand.ly',
  't.ly',
  'tiny.cc',
  'lnkd.in',
  'short.link',
  's.id',
])

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'work',
  'click',
  'link',
  'buzz',
  'icu',
  'live',
  'rest',
  'cam',
  'monster',
  'quest',
  'zip',
  'mov',
  'cyou',
  'sbs',
  'loan',
  'download',
])

const LURE_KEYWORD =
  /(login|signin|verify|secure|account|update|wallet|billing|confirm|unlock|recovery|support|helpdesk|redirect|redeliver|delivery|claim|reward|prize|tracking)/i

const EXECUTABLE_EXT = /\.(exe|apk|scr|bat|cmd|msi|jar|dmg|vbs)$/i

const BRANDS: { token: string; domains: string[] }[] = [
  { token: 'paypal', domains: ['paypal.com', 'paypal.me'] },
  { token: 'amazon', domains: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.ca', 'amazon.com.au', 'amazon.in'] },
  { token: 'usps', domains: ['usps.com'] },
  { token: 'fedex', domains: ['fedex.com'] },
  { token: 'dhl', domains: ['dhl.com'] },
  { token: 'ups', domains: ['ups.com'] },
  { token: 'netflix', domains: ['netflix.com'] },
  { token: 'microsoft', domains: ['microsoft.com', 'microsoftonline.com', 'live.com', 'office.com'] },
  { token: 'apple', domains: ['apple.com', 'icloud.com'] },
  { token: 'coinbase', domains: ['coinbase.com'] },
  { token: 'binance', domains: ['binance.com'] },
  { token: 'whatsapp', domains: ['whatsapp.com'] },
  { token: 'chase', domains: ['chase.com'] },
  { token: 'hsbc', domains: ['hsbc.com', 'hsbc.co.uk'] },
  { token: 'barclays', domains: ['barclays.com', 'barclays.co.uk'] },
  { token: 'royalmail', domains: ['royalmail.com'] },
]

const TRUSTED_DOMAINS = [
  'gov',
  'gov.uk',
  'gov.au',
  'edu',
  'google.com',
  'youtube.com',
  'github.com',
  'wikipedia.org',
  'mozilla.org',
  'spotify.com',
  'stripe.com',
  'shopify.com',
  'slack.com',
  'zoom.us',
  'dropbox.com',
  'notion.so',
  'vercel.com',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'x.com',
  'twitter.com',
  ...BRANDS.flatMap((brand) => brand.domains),
]

function isIpHost(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')
}

function isTrustedHost(host: string): boolean {
  return TRUSTED_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`))
}

function findBrandMimic(host: string): string | null {
  const parts = host.split(/[.-]/)
  for (const brand of BRANDS) {
    const official = brand.domains.some((domain) => host === domain || host.endsWith(`.${domain}`))
    if (official) continue
    const mentions = parts.some((part) => part === brand.token || (brand.token.length > 3 && part.includes(brand.token)))
    if (mentions) return brand.token === 'royalmail' ? 'Royal Mail' : brand.token.charAt(0).toUpperCase() + brand.token.slice(1)
  }
  return null
}

function normalizeUrlInput(raw: string): { url: URL; assumedScheme: boolean } {
  const trimmed = raw.trim()
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
  const candidate = hasScheme ? trimmed : `https://${trimmed}`
  let parsed: URL
  try {
    parsed = new URL(candidate)
  } catch {
    throw new Error('INVALID_URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('INVALID_URL')
  if (!parsed.hostname.includes('.') && !isIpHost(parsed.hostname)) throw new Error('INVALID_URL')
  return { url: parsed, assumedScheme: !hasScheme }
}

export function inspectUrl(rawUrl: string): UrlCheck[] {
  const { url, assumedScheme } = normalizeUrlInput(rawUrl)
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
  const tld = hostname.split('.').pop() ?? ''
  const trusted = isTrustedHost(hostname)
  const mimicBrand = findBrandMimic(hostname)
  const lureMatch = trusted ? null : hostname.match(LURE_KEYWORD)
  const labels = hostname.split('.').filter(Boolean)
  const checks: UrlCheck[] = []

  checks.push({
    id: 'structure',
    label: 'Valid web address',
    status: 'pass',
    detail: assumedScheme
      ? 'No scheme was supplied — analysed as https:// by assumption.'
      : `Parsed successfully with hostname ${hostname}.`,
    weight: 0,
  })

  checks.push(
    url.protocol === 'https:'
      ? { id: 'https', label: 'Encrypted connection (HTTPS)', status: 'pass', detail: 'Connection is encrypted with HTTPS.', weight: 14 }
      : {
          id: 'https',
          label: 'Encrypted connection (HTTPS)',
          status: 'warn',
          detail: 'Uses unencrypted HTTP — traffic can be intercepted or altered.',
          weight: 14,
        },
  )

  const ipHost = isIpHost(hostname)
  checks.push(
    ipHost
      ? {
          id: 'ip_host',
          label: 'Named domain instead of a raw IP address',
          status: 'fail',
          detail: `Hostname is a raw IP address (${hostname}) — common in evasive phishing.`,
          weight: 22,
        }
      : { id: 'ip_host', label: 'Named domain instead of a raw IP address', status: 'pass', detail: 'Hostname is a named domain.', weight: 22 },
  )

  const shortener = SHORTENER_HOSTS.has(hostname)
  checks.push(
    shortener
      ? {
          id: 'shortener',
          label: 'Not a link shortener',
          status: 'warn',
          detail: `${hostname} is a link shortener — the final destination is hidden.`,
          weight: 22,
        }
      : { id: 'shortener', label: 'Not a link shortener', status: 'pass', detail: 'Hostname is not on the known shortener list.', weight: 22 },
  )

  const riskyTld = SUSPICIOUS_TLDS.has(tld)
  checks.push(
    riskyTld
      ? {
          id: 'suspicious_tld',
          label: 'Reputable domain ending',
          status: 'warn',
          detail: `Domain ends in .${tld}, which is frequently abused in scam campaigns.`,
          weight: 20,
        }
      : { id: 'suspicious_tld', label: 'Reputable domain ending', status: 'pass', detail: `Domain ending (.${tld}) is not on the high-risk list.`, weight: 20 },
  )

  const punycode = hostname.startsWith('xn--') || labels.some((label) => label.startsWith('xn--')) || /[^\x00-\x7F]/.test(hostname)
  checks.push(
    punycode
      ? {
          id: 'punycode',
          label: 'No punycode or mixed-alphabet characters',
          status: 'fail',
          detail: 'Hostname uses punycode or non-Latin characters — often used for lookalike domains.',
          weight: 22,
        }
      : {
          id: 'punycode',
          label: 'No punycode or mixed-alphabet characters',
          status: 'pass',
          detail: 'Hostname uses plain Latin characters.',
          weight: 22,
        },
  )

  checks.push(
    mimicBrand
      ? {
          id: 'brand_mimic',
          label: 'Does not mimic a trusted brand',
          status: 'fail',
          detail: `Hostname references “${mimicBrand}” but is not its official domain.`,
          weight: 22,
        }
      : {
          id: 'brand_mimic',
          label: 'Does not mimic a trusted brand',
          status: 'pass',
          detail: 'No trusted brand name is imitated in the hostname.',
          weight: 22,
        },
  )

  checks.push(
    lureMatch
      ? {
          id: 'lure_keywords',
          label: 'No lure words in the hostname',
          status: 'warn',
          detail: `Hostname contains the lure word “${lureMatch[0].toLowerCase()}”.`,
          weight: 12,
        }
      : {
          id: 'lure_keywords',
          label: 'No lure words in the hostname',
          status: 'pass',
          detail: trusted ? 'Hostname belongs to a well-known domain.' : 'No lure words found in the hostname.',
          weight: 12,
        },
  )

  const complexHost = !ipHost && (labels.length >= 4 || hostname.length > 32)
  checks.push(
    complexHost
      ? {
          id: 'subdomains',
          label: 'Simple hostname structure',
          status: 'warn',
          detail: `Hostname is complex (${labels.length} parts, ${hostname.length} characters).`,
          weight: 8,
        }
      : { id: 'subdomains', label: 'Simple hostname structure', status: 'pass', detail: 'Hostname structure looks ordinary.', weight: 8 },
  )

  const nonStandardPort = url.port !== '' && url.port !== '80' && url.port !== '443'
  checks.push(
    nonStandardPort
      ? {
          id: 'port',
          label: 'Uses a standard web port',
          status: 'warn',
          detail: `Non-standard port :${url.port} — unusual for public services.`,
          weight: 8,
        }
      : { id: 'port', label: 'Uses a standard web port', status: 'pass', detail: 'No unusual port in use.', weight: 8 },
  )

  const longUrl = url.href.length > 110
  checks.push(
    longUrl
      ? {
          id: 'url_length',
          label: 'Reasonable URL length',
          status: 'warn',
          detail: `URL is ${url.href.length} characters long — long addresses often hide the real destination.`,
          weight: 6,
        }
      : { id: 'url_length', label: 'Reasonable URL length', status: 'pass', detail: `${url.href.length} characters.`, weight: 6 },
  )

  const redirectKey = [...url.searchParams.keys()].find((key) =>
    ['url', 'redirect', 'next', 'goto', 'return', 'continue', 'dest', 'target'].includes(key.toLowerCase()),
  )
  checks.push(
    redirectKey
      ? {
          id: 'redirect_param',
          label: 'No embedded redirect target',
          status: 'warn',
          detail: `Query parameter “${redirectKey}” suggests the link forwards to another site.`,
          weight: 10,
        }
      : { id: 'redirect_param', label: 'No embedded redirect target', status: 'pass', detail: 'No redirect-style query parameters found.', weight: 10 },
  )

  const executable = url.pathname.match(EXECUTABLE_EXT)
  checks.push(
    executable
      ? {
          id: 'executable',
          label: 'No executable download in the path',
          status: 'fail',
          detail: `Path points to an executable file (${executable[0]}) — high risk of malware.`,
          weight: 18,
        }
      : { id: 'executable', label: 'No executable download in the path', status: 'pass', detail: 'Path does not end in an executable file type.', weight: 18 },
  )

  const atTrick = rawUrl.includes('@')
  checks.push(
    atTrick
      ? {
          id: 'at_symbol',
          label: 'No “@” trick in the address',
          status: 'fail',
          detail: 'Address contains “@” before the path, which can disguise the real host.',
          weight: 18,
        }
      : { id: 'at_symbol', label: 'No “@” trick in the address', status: 'pass', detail: 'No credential-style “@” section in the address.', weight: 18 },
  )

  return checks
}

/* ------------------------------------------------------------------ */
/* Text (message / screenshot) rules                                   */
/* ------------------------------------------------------------------ */

interface TextRule {
  id: string
  label: string
  category: IndicatorCategory
  weight: number
  pattern: RegExp
}

const TEXT_RULES: TextRule[] = [
  {
    id: 'urgency',
    label: 'Urgency or pressure tactics',
    category: 'urgency',
    weight: 12,
    pattern:
      /\b(?:immediat(?:e|ely)|urgent(?:ly)?|act\s+(?:now|fast|today)|right\s+away|within\s+\d+\s*(?:hours?|hrs?|minutes?|days?)|expires?\s+(?:today|tonight|soon)|final\s+(?:notice|warning)|last\s+chance|limited\s+time|hurry(?:\s+up)?|claim\s+(?:now|your)|verify\s+now|pay\s+now|asap|don['’]t\s+delay)\b/i,
  },
  {
    id: 'money_request',
    label: 'Asks you to send or pay money',
    category: 'financial',
    weight: 16,
    pattern: /\b(?:send|transfer|wire|lend|loan|pay)\b[^.?!\n]{0,24}?(?:£|\$|€)\s?\d|(?:£|\$|€)\s?\d[\d,.]*/i,
  },
  {
    id: 'relationship_claim',
    label: 'Claims a new number or lost phone',
    category: 'impersonation',
    weight: 14,
    pattern:
      /\b(?:this\s+is\s+my\s+new\s+number|i\s+lost\s+my\s+phone|don['’]t\s+have\s+my\s+phone|my\s+phone\s+(?:is\s+)?broken|it['’]s\s+me,?\s+(?:mum|mom|dad))\b/i,
  },
  {
    id: 'credential_request',
    label: 'Asks you to verify or confirm account details',
    category: 'credential',
    weight: 22,
    pattern:
      /\b(?:verify|confirm|update|re-?enter|validate|provide|reactivate)\s+(?:your\s+)?(?:account|identity|details|information|payment|card|bank|login|password|pin|billing)\b/i,
  },
  {
    id: 'sensitive_data',
    label: 'Requests codes or sensitive data',
    category: 'credential',
    weight: 16,
    pattern:
      /\b(?:one[-\s]?time\s+(?:code|password|pin)|otp\b|verification\s+code|security\s+code|password\b|pin\b|social\s+security(?:\s+number)?|ssn\b|card\s+number|cvv\b|login\s+credentials|2fa\s+code|share\s+the\s+code|read\s+(?:out|back)\s+the\s+code)\b/i,
  },
  {
    id: 'financial_lure',
    label: 'Prize, refund or money lure',
    category: 'financial',
    weight: 20,
    pattern:
      /\b(?:you(?:['’]ve|\s+have)?\s+won|winner|congratulations|prize|lottery|jackpot|gift\s?cards?|free\s+gift|claim\s+(?:your|a)\s+(?:reward|prize|refund)|refund|tax\s+(?:refund|return)|rebate|compensation|inheritance|bitcoin|crypto(?:currency)?|usdt|wire\s+transfer|bank\s+transfer|processing\s+fee|redelivery\s+fee|shipping\s+fee|small\s+fee|payment\s+required|outstanding\s+(?:balance|payment|fee)|unpaid\s+(?:fine|toll|fee|balance))\b/i,
  },
  {
    id: 'threat',
    label: 'Threatens suspension, loss or legal action',
    category: 'threat',
    weight: 14,
    pattern:
      /\b(?:suspend(?:ed|sion)?|deactivat(?:ed|e)|blocked|locked|terminat(?:ed|e)|legal\s+action|lawsuit|police|arrest(?:ed)?|penalt(?:y|ies)|account\s+will\s+be\s+(?:closed|suspended|locked)|returned\s+to\s+sender|account\s+(?:is\s+)?(?:at\s+risk|compromised))\b/i,
  },
  {
    id: 'impersonation',
    label: 'References a brand or authority',
    category: 'impersonation',
    weight: 12,
    pattern:
      /\b(?:your\s+bank|paypal|amazon|apple\s+(?:id|support|security)|microsoft|netflix|irs\b|hmrc\b|social\s+security\s+administration|medicare|customs|usps|fedex|dhl\b|ups\b|royal\s+mail|australia\s+post|canada\s+post|whatsapp\s+(?:support|team)|google\s+security|coinbase|binance|revenue\s+service|toll\s+(?:authority|service))\b/i,
  },
  {
    id: 'generic_greeting',
    label: 'Generic or impersonal greeting',
    category: 'formatting',
    weight: 6,
    pattern: /^\s*(?:dear\s+(?:customer|user|client|sir|madam|member|valued)|hello\s+dear|dear\s+valued|attention[:\s]+(?:customer|user)|greetings)\b/i,
  },
  {
    id: 'callback',
    label: 'Pushes to a phone number or callback channel',
    category: 'contact',
    weight: 6,
    pattern:
      /\b(?:call\s+(?:us\s+|now\s+|back\s+)?(?:on|at)?\s*\+?\(?\d[\d\s().-]{7,}|call\s+back|contact\s+us\s+at|whatsapp\s+(?:us\s+)?(?:on|at)|telegram\b|text\s+(?:back|us)|reply\s+(?:with\s+)?(?:your|the|yes|stop))\b/i,
  },
  {
    id: 'secrecy',
    label: 'Requests secrecy or remote access',
    category: 'secrecy',
    weight: 20,
    pattern:
      /\b(?:do\s+not\s+tell|don['’]t\s+tell|keep\s+this\s+(?:confidential|secret|between\s+us)|don['’]t\s+share\s+this|anydesk|teamviewer|remote\s+(?:access|desktop)|western\s+union|moneygram|gift\s?card\s+(?:code|pin))\b/i,
  },
]

const URL_INDICATOR_LABELS: Record<string, string> = {
  https: 'Link is not encrypted (HTTP)',
  ip_host: 'Link points to a raw IP address',
  shortener: 'Uses a shortened link',
  suspicious_tld: 'High-risk domain ending',
  punycode: 'Obfuscated international domain',
  brand_mimic: 'Domain mimics a trusted brand',
  lure_keywords: 'Lure words in the hostname',
  subdomains: 'Complex or unusually long hostname',
  port: 'Non-standard network port',
  url_length: 'Unusually long URL',
  redirect_param: 'Embedded redirect parameter',
  executable: 'Executable file download',
  at_symbol: 'Address uses an “@” disguise',
}

const LINK_CHECK_TO_INDICATOR: Record<string, { label: string; category: IndicatorCategory }> = {
  ip_host: { label: 'Link points to a raw IP address', category: 'link' },
  shortener: { label: 'Uses a shortened link', category: 'link' },
  suspicious_tld: { label: 'Link uses a high-risk domain ending', category: 'link' },
  punycode: { label: 'Link uses an obfuscated international domain', category: 'link' },
  brand_mimic: { label: 'Link domain mimics a trusted brand', category: 'link' },
  lure_keywords: { label: 'Link domain contains lure words', category: 'link' },
  https: { label: 'Link is not encrypted (HTTP)', category: 'link' },
  executable: { label: 'Link downloads an executable file', category: 'link' },
  at_symbol: { label: 'Link hides its host with an “@” trick', category: 'link' },
}

function pushUnique(list: Indicator[], indicator: Indicator) {
  if (!list.some((existing) => existing.id === indicator.id)) list.push(indicator)
}

export function analyzeMessage(text: string, source?: MessageSource): AnalysisResult {
  const result = analyzeTextContent(text, 'message', source)
  return source ? { ...result, source } : result
}

export function analyzeScreenshotText(text: string): AnalysisResult {
  return analyzeTextContent(text, 'screenshot', undefined, text)
}

function analyzeTextContent(
  text: string,
  kind: Extract<ScanType, 'message' | 'screenshot'>,
  source?: MessageSource,
  extracted?: string,
): AnalysisResult {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  if (!normalized) throw new Error('EMPTY_TEXT')

  const indicators: Indicator[] = []

  for (const rule of TEXT_RULES) {
    const match = normalized.match(rule.pattern)
    if (!match) continue
    indicators.push({
      id: rule.id,
      label: rule.label,
      category: rule.category,
      detail: `Matched “${snippet(match[0])}”`,
      weight: rule.weight,
    })
  }

  const letters = normalized.replace(/[^A-Za-z]/g, '')
  const capitals = normalized.replace(/[^A-Z]/g, '')
  if (letters.length >= 14 && capitals.length / letters.length >= 0.6) {
    indicators.push({
      id: 'caps',
      label: 'Excessive capitalisation',
      category: 'formatting',
      detail: `${Math.round((capitals.length / letters.length) * 100)}% of letters are uppercase.`,
      weight: 6,
    })
  }

  const urls = extractUrls(normalized)
  if (urls.length > 0) {
    indicators.push({
      id: 'link_present',
      label: 'Contains a link',
      category: 'link',
      detail: `Includes ${snippet(urls[0], 64)}${urls.length > 1 ? ` (+${urls.length - 1} more)` : ''}`,
      weight: 8,
    })

    for (const candidate of urls.slice(0, 3)) {
      let checks: UrlCheck[] | null = null
      try {
        checks = inspectUrl(candidate)
      } catch {
        checks = null
      }
      if (!checks) continue
      for (const check of checks) {
        if (check.status === 'pass') continue
        const mapped = LINK_CHECK_TO_INDICATOR[check.id]
        if (!mapped) continue
        pushUnique(indicators, {
          id: `link_${check.id}`,
          label: mapped.label,
          category: mapped.category,
          detail: check.detail,
          weight: check.weight,
        })
      }
    }
  }

  const score = clampScore(indicators.reduce((total, indicator) => total + indicator.weight, 0))
  const { verdict, riskLevel } = verdictForScore(score)
  const categories = new Set(indicators.map((indicator) => indicator.category))
  const classification = classifyMessage(normalized, categories, score, indicators)
  const top = [...indicators].sort((a, b) => b.weight - a.weight)[0]

  let summary: string
  if (verdict === 'safe') {
    summary =
      'The demo rule set matched no meaningful scam indicators in this text. Keep treating unexpected requests for money, codes or personal data with caution.'
  } else {
    summary = `The demo rule set matched ${indicators.length} indicator${indicators.length === 1 ? '' : 's'}, led by “${top.label.toLowerCase()}”. ${
      verdict === 'malicious'
        ? 'Treat this message as unsafe: do not reply, tap links or share any codes.'
        : 'Pause before acting and verify the sender through an official channel you trust.'
    }`
  }

  const recommendations = messageRecommendations(categories, verdict)

  return {
    kind,
    verdict,
    classification,
    riskLevel,
    score,
    summary,
    indicators: indicators.sort((a, b) => b.weight - a.weight),
    recommendations,
    ...(source ? { source } : {}),
    ...(extracted !== undefined ? { extracted } : {}),
    engine: 'demo-rules',
    analyzedAt: new Date().toISOString(),
  }
}

function classifyMessage(
  text: string,
  categories: Set<IndicatorCategory>,
  score: number,
  indicators: Indicator[],
): string {
  if (score < SUSPICIOUS_AT) return 'No scam indicators found'

  const mentionsParcel = /\b(usps|fedex|dhl|ups|royal\s+mail|australia\s+post|canada\s+post|parcel|package|shipment|delivery)\b/i.test(text)
  const claimsRelationship = indicators.some((indicator) => indicator.id === 'relationship_claim')
  if (mentionsParcel && (categories.has('impersonation') || categories.has('financial'))) return 'Parcel delivery scam'
  if (claimsRelationship) return 'Family emergency scam'
  if (categories.has('credential') && (categories.has('link') || categories.has('impersonation') || categories.has('threat'))) {
    return 'Phishing attempt'
  }
  if (categories.has('credential')) return 'Credential harvesting attempt'
  if (categories.has('secrecy')) return 'Remote-access or payment scam'
  if (categories.has('financial')) return 'Prize or refund scam'
  if (categories.has('threat')) return 'Intimidation scam'
  if (categories.has('impersonation')) return 'Brand impersonation'
  return 'Suspicious message'
}

function messageRecommendations(categories: Set<IndicatorCategory>, verdict: Verdict): string[] {
  if (verdict === 'safe') {
    return [
      'Even with a clean result, confirm unexpected requests through a channel you already trust.',
      'Report suspected scams to your local fraud reporting centre, then delete the message.',
    ]
  }
  const recommendations: string[] = ['Do not reply, call numbers in the message, or open any of its links.']
  if (categories.has('credential')) {
    recommendations.push('Never share passwords, PINs or one-time codes — legitimate organisations will not ask for them.')
  }
  if (categories.has('financial')) {
    recommendations.push('If you entered payment details, contact your bank using the number on the back of your card.')
  }
  if (categories.has('impersonation') || categories.has('threat')) {
    recommendations.push('Check your account by opening the organisation’s official app or typing its website address yourself.')
  }
  if (categories.has('secrecy')) {
    recommendations.push('Refuse requests for remote-access apps, gift-card payments or wire transfers.')
  }
  if (categories.has('link')) {
    recommendations.push('Preview the full link destination before opening anything.')
  }
  recommendations.push('Report the message as spam or phishing, then delete it.')
  return recommendations
}

/* ------------------------------------------------------------------ */
/* URL analysis                                                        */
/* ------------------------------------------------------------------ */

export function analyzeUrl(rawUrl: string): AnalysisResult {
  return analyzeUrlContent(rawUrl, 'url')
}

function analyzeUrlContent(rawUrl: string, kind: Extract<ScanType, 'url' | 'qr'>, extracted?: string): AnalysisResult {
  const checks = inspectUrl(rawUrl)
  const normalized = rawUrl.trim()
  const score = clampScore(checks.reduce((total, check) => total + (check.status === 'pass' ? 0 : check.weight), 0))
  const { verdict, riskLevel } = verdictForScore(score)
  const classification = classifyUrl(checks, verdict)

  const indicators: Indicator[] = checks
    .filter((check) => check.status !== 'pass')
    .map((check) => ({
      id: `url_${check.id}`,
      label: URL_INDICATOR_LABELS[check.id] ?? check.label,
      category: 'link' as IndicatorCategory,
      detail: check.detail,
      weight: check.weight,
    }))
    .sort((a, b) => b.weight - a.weight)

  const top = indicators[0]
  let summary: string
  if (verdict === 'safe') {
    summary = 'No structural, technical or brand-impersonation checks failed. This demo does not query live blocklists, so stay alert around unfamiliar sites.'
  } else {
    summary = `The demo rule set flagged ${indicators.length} of ${checks.length} checks${top ? `, led by “${top.label.toLowerCase()}”` : ''}. ${
      verdict === 'malicious' ? 'Avoid opening this link or entering any details on it.' : 'Approach with caution and verify where it really leads.'
    }`
  }

  const failed = new Set(checks.filter((check) => check.status !== 'pass').map((check) => check.id))
  const recommendations: string[] = []
  if (verdict === 'safe') {
    recommendations.push('This is a rule-based demo check, not a live reputation lookup — verify high-stakes actions inside the official app.')
    recommendations.push('Before signing in, confirm HTTPS and check the domain spelling.')
  } else if (verdict === 'malicious') {
    recommendations.push('Do not open the link or enter credentials or payment details on it.')
    recommendations.push('If you already visited it, change any password you entered and turn on two-factor authentication.')
    recommendations.push('Report the link to your email or messaging provider.')
  } else {
    recommendations.push('Reach the organisation by typing its official address yourself instead of using this link.')
    if (failed.has('shortener')) recommendations.push('Ask the sender for the full destination or expand the short link before opening it.')
    if (failed.has('https')) recommendations.push('Avoid entering any information on an HTTP-only page.')
    if (failed.has('brand_mimic')) recommendations.push('Report the domain for impersonating the brand it references.')
  }

  return {
    kind,
    verdict,
    classification,
    riskLevel,
    score,
    summary,
    indicators,
    checks,
    recommendations,
    ...(extracted !== undefined ? { extracted: normalized } : {}),
    engine: 'demo-rules',
    analyzedAt: new Date().toISOString(),
  }
}

function classifyUrl(checks: UrlCheck[], verdict: Verdict): string {
  if (verdict === 'safe') return 'No URL threats found'
  const failed = new Set(checks.filter((check) => check.status !== 'pass').map((check) => check.id))
  if (failed.has('brand_mimic') && (failed.has('lure_keywords') || failed.has('punycode') || failed.has('https'))) return 'Phishing URL'
  if (failed.has('brand_mimic')) return 'Brand-lookalike domain'
  if (failed.has('ip_host')) return 'Deceptive IP-hosted link'
  if (failed.has('executable')) return 'Malware download link'
  if (failed.has('shortener')) return verdict === 'malicious' ? 'High-risk shortened link' : 'Shortened link — destination hidden'
  if (failed.has('punycode')) return 'Lookalike internationalised domain'
  if (failed.has('suspicious_tld')) return 'High-risk domain ending'
  if (failed.has('https')) return 'Unencrypted website'
  return verdict === 'malicious' ? 'Malicious URL' : 'Suspicious URL'
}

/* ------------------------------------------------------------------ */
/* QR content routing                                                  */
/* ------------------------------------------------------------------ */

function looksLikeSingleUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed || /\s/.test(trimmed)) return false
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return true
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)
}

export function analyzeQrContent(content: string): AnalysisResult {
  const decoded = content.trim()
  if (!decoded) throw new Error('EMPTY_TEXT')
  if (looksLikeSingleUrl(decoded)) {
    return analyzeUrlContent(decoded, 'qr', decoded)
  }
  const textResult = analyzeTextContent(decoded, 'screenshot', undefined, decoded)
  return { ...textResult, kind: 'qr' }
}

export function analyzeDemo(kind: ScanType, text: string, source?: MessageSource): AnalysisResult {
  switch (kind) {
    case 'message':
      return analyzeMessage(text, source)
    case 'screenshot':
      return analyzeScreenshotText(text)
    case 'qr':
      return analyzeQrContent(text)
    case 'url':
      return analyzeUrl(text)
  }
}
