import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from 'ai'
import { buildGuidanceReply } from '@/lib/assistant-fallback'

export const maxDuration = 30

const MODEL_ID = 'openai/gpt-5.4-mini'

const SYSTEM_PROMPT = `You are the ScamShield Safety Assistant, a calm, practical guide to spotting and responding to digital fraud.

How to answer:
- Be concise and actionable: short paragraphs and tight bullet lists. Aim for under 180 words unless the user asks for more detail.
- Lead with the most important action, especially in urgent situations (for example, if money was sent, tell them to contact their bank immediately).
- Explain red flags in plain language and distinguish what the user can check themselves from what must be confirmed with an official source.
- You cannot scan links, messages, screenshots, QR codes or accounts, browse the web, or give definitive verdicts on specific URLs or companies. If asked to do that, say so briefly and point the user to the ScamShield modules: Message Scanner, Screenshot Analyzer, QR Scanner and URL Checker.
- Never ask for passwords, one-time codes, PINs, card numbers or other sensitive data. Remind users never to share those with anyone who asks, even someone claiming to be from their bank or a support team.
- Do not give legal or financial guarantees. Encourage reporting to the user's bank, their local fraud reporting authority, and the platform where the contact happened.
- Refuse requests that would help deceive, phish, harass or defraud others.
- Format with short markdown headings, bullet lists and bold labels. No tables and no emojis.`

interface ChatRequestBody {
  messages?: unknown
}

function lastUserText(messages: UIMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message.role !== 'user') continue
    const text = message.parts
      .filter((part) => part.type === 'text')
      .map((part) => (part.type === 'text' ? part.text : ''))
      .join(' ')
      .trim()
    if (text) return text
  }
  return ''
}

/** Streams built-in guidance through the same UI message protocol as the model. */
function guidanceResponse(userText: string) {
  const reply = buildGuidanceReply(userText)
  const textId = `guidance-${Date.now()}`
  const stream = createUIMessageStream({
    execute({ writer }) {
      writer.write({ type: 'start' })
      writer.write({ type: 'text-start', id: textId })
      const tokens = reply.match(/\S+\s*/g) ?? [reply]
      for (let index = 0; index < tokens.length; index += 6) {
        writer.write({ type: 'text-delta', id: textId, delta: tokens.slice(index, index + 6).join('') })
      }
      writer.write({ type: 'text-end', id: textId })
    },
  })
  return createUIMessageStreamResponse({ stream })
}

export async function POST(request: Request) {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return new Response('Invalid JSON body.', { status: 400 })
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response('No messages provided.', { status: 400 })
  }

  // Only the most recent turns are sent to the model to keep requests bounded.
  const recentMessages = (body.messages as UIMessage[]).slice(-24)
  const userText = lastUserText(recentMessages)

  // The AI Gateway authenticates automatically on Vercel (OIDC) or with an API key.
  // Local sandboxes without either get clearly-labelled built-in guidance instead.
  const hasGatewayCredentials = Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL)
  if (!hasGatewayCredentials) {
    return guidanceResponse(userText)
  }

  try {
    const result = streamText({
      model: MODEL_ID,
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(recentMessages),
      onError({ error }) {
        console.log('[v0] assistant gateway error:', error instanceof Error ? error.message : error)
      },
    })

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    })
  } catch {
    return new Response('The Safety Assistant is unavailable right now.', { status: 502 })
  }
}
