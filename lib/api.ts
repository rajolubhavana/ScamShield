
import { analyzeDemo, inspectUrl } from './detection'
import type {
  AnalysisResult,
  MessageSource,
  ModelFeature,
  ScanType,
} from './types'

/**
 * ScamShield API adapter.
 *
 * Message Scanner and Screenshot Analyzer:
 * Use the trained FastAPI ML model when configured.
 *
 * URL Checker and other scanners:
 * Continue using the existing demo engine.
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

/**
 * Send message or screenshot text to the FastAPI ML backend.
 *
 * The existing backend message endpoint accepts:
 * { message: string }
 *
 * Screenshot OCR text is also sent through this endpoint.
 */
async function requestBackend(
  text: string,
  source?: MessageSource,
  kind: ScanType = 'message',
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
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AnalysisError(
        'The backend request timed out. Please try again.',
        true,
      )
    }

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
  ).trim().toLowerCase()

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
      `Unknown classification received from backend: ${classification || 'empty response'}`,
      true,
    )
  }

  const features: ModelFeature[] = Array.isArray(
    payload.influential_features,
  )
    ? payload.influential_features
    : []

  return {
    kind,
    verdict: mapped.verdict,
    classification: classification.toUpperCase(),
    riskLevel: mapped.riskLevel,
    summary: `The trained machine learning model classified this ${kind === 'screenshot' ? 'screenshot text' : 'message'} as ${classification}. This prediction is not a guarantee of safety.`,
    indicators: [],
    features,
    recommendations: [
      payload.recommendation ??
        'Exercise caution with unexpected messages. Never share OTPs, passwords or banking details.',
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

  /**
   * Use the actual trained ML model for:
   * 1. Message Scanner
   * 2. Screenshot Analyzer
   *
   * Screenshot OCR text is passed to the same
   * message classification endpoint.
   */
  if (
    IS_BACKEND_CONFIGURED &&
    (kind === 'message' || kind === 'screenshot')
  ) {
    return requestBackend(text, source, kind)
  }

  /**
   * Other scanners continue using demo mode.
   */
  assertUsableInput(kind, text)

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
