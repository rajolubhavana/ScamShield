
import { analyzeDemo, inspectUrl } from './detection'
import type {
  AnalysisResult,
  MessageSource,
  ModelFeature,
  ScanType,
} from './types'

/**
 * Analysis adapter.
 *
 * Demo mode (default):
 * Uses deterministic rule checks in the browser.
 *
 * FastAPI mode:
 * Uses the actual backend for message classification.
 *
 * Message endpoint:
 * POST {base}/v1/scan/message
 * Request: { "message": string }
 *
 * Other scan types currently use demo mode.
 */

const RAW_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

export const IS_BACKEND_CONFIGURED = API_BASE_URL.length > 0

export const API_ENDPOINTS: {
  kind: ScanType
  endpoint: string
  body: string
}[] = [
  { kind: 'message', endpoint: '/v1/scan/message', body: '{ message }' },
  { kind: 'url', endpoint: '/v1/scan/url', body: '{ url }' },
  { kind: 'qr', endpoint: '/v1/scan/qr', body: '{ content }' },
  { kind: 'screenshot', endpoint: '/v1/scan/screenshot', body: '{ text }' },
]

export class AnalysisError extends Error {
  retryable: boolean

  constructor(message: string, retryable = true) {
    super(message)
    this.name = 'AnalysisError'
    this.retryable = retryable
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function assertUsableInput(kind: ScanType, value: string) {
  const trimmed = value.trim()

  if (!trimmed) {
    throw new AnalysisError(
      kind === 'url'
        ? 'Enter a URL to check.'
        : 'Enter some content to analyse.',
      false,
    )
  }

  if (kind === 'url') {
    try {
      inspectUrl(trimmed)
    } catch {
      throw new AnalysisError(
        'That doesn’t look like a valid web address. Check the spelling and include a domain like example.com.',
        false,
      )
    }
  }
}

async function requestBackend(
  text: string,
  source?: MessageSource,
): Promise<AnalysisResult> {
  const controller = new AbortController()

  const timeout = setTimeout(() => {
    controller.abort()
  }, 20000)

  let response: Response

  try {
    response = await fetch(
      `${API_BASE_URL}/v1/scan/message`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
        }),
        signal: controller.signal,
      },
    )
  } catch {
    throw new AnalysisError(
      'Could not reach the FastAPI backend. Check that it is running.',
      true,
    )
  } finally {
    clearTimeout(timeout)
  }

  if (!response.ok) {
    throw new AnalysisError(
      `Backend responded with ${response.status}. Please try again.`,
      true,
    )
  }

  const payload: {
    classification?: string
    recommendation?: string
    influential_features?: ModelFeature[]
  } = await response.json()

  const classification = String(
    payload.classification ?? '',
  ).toLowerCase()

  const resultMap = {
    normal: {
      verdict: 'safe',
      riskLevel: 'low',
    },
    spam: {
      verdict: 'suspicious',
      riskLevel: 'medium',
    },
    scam: {
      verdict: 'malicious',
      riskLevel: 'high',
    },
  } as const

  const mapped =
    resultMap[classification as keyof typeof resultMap]

  if (!mapped) {
    throw new AnalysisError(
      'Unknown classification received from backend.',
    )
  }

  const features: ModelFeature[] = Array.isArray(
    payload.influential_features,
  )
    ? payload.influential_features
    : []

  return {
    kind: 'message',
    verdict: mapped.verdict,
    classification: classification.toUpperCase(),
    riskLevel: mapped.riskLevel,
    summary: `The trained machine learning model classified this message as ${classification}. This prediction is not a guarantee of safety.`,
    indicators: [],
    features,
    recommendations: [
      payload.recommendation ??
        'Exercise caution with unexpected messages.',
    ],
    source,
    engine: 'fastapi',
    analyzedAt: new Date().toISOString(),
  }
}

export interface AnalyzeInput {
  kind: ScanType
  text: string
  source?: MessageSource
}

export async function analyze(
  input: AnalyzeInput,
): Promise<AnalysisResult> {
  const { kind, source } = input

  const text = input.text.trim()

  if (!text) {
    throw new AnalysisError(
      kind === 'url'
        ? 'Enter a URL to check.'
        : 'Enter some content to analyse.',
      false,
    )
  }

  // Use the actual FastAPI ML model for message scanning.
  if (IS_BACKEND_CONFIGURED && kind === 'message') {
    return requestBackend(text, source)
  }

  // Other scan types currently use the demo engine.
  assertUsableInput(kind, text)

  // Brief visible latency for demo mode.
  await delay(650 + Math.floor(Math.random() * 450))

  try {
    return analyzeDemo(kind, text, source)
  } catch {
    throw new AnalysisError(
      'The scanned content could not be analysed. It may be malformed or empty.',
      kind !== 'url',
    )
  }
}
