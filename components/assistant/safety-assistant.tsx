'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai/ui'
import { ArrowUpRight, Bot, Send, ShieldCheck, Square, Trash2 } from 'lucide-react'
import { ASSISTANT_PLAYBOOK, SUGGESTED_QUESTIONS } from '@/lib/demo-data'
import { cn } from '@/lib/utils'
import { DemoNotice } from '@/components/shared/demo-notice'
import { PageHeader } from '@/components/shared/page-header'
import { ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'

function renderInline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((token, index) => {
      if (token.startsWith('**') && token.endsWith('**')) {
        return (
          <strong key={index} className="font-semibold text-foreground">
            {token.slice(2, -2)}
          </strong>
        )
      }
      if (token.startsWith('`') && token.endsWith('`')) {
        return (
          <code key={index} className="rounded bg-background/70 px-1 py-0.5 font-mono text-[12px] text-cyan">
            {token.slice(1, -1)}
          </code>
        )
      }
      return <span key={index}>{token}</span>
    })
}

type TextBlock =
  | { kind: 'paragraph' | 'heading'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }

function AssistantText({ text }: { text: string }) {
  const blocks: TextBlock[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const bullet = line.match(/^[-*•]\s+(.*)$/)
    const numbered = line.match(/^\d+[.)]\s+(.*)$/)
    const heading = line.match(/^#{1,4}\s+(.*)$/)
    const last = blocks[blocks.length - 1]
    if (bullet) {
      if (last && last.kind === 'ul') last.items.push(bullet[1])
      else blocks.push({ kind: 'ul', items: [bullet[1]] })
    } else if (numbered) {
      if (last && last.kind === 'ol') last.items.push(numbered[1])
      else blocks.push({ kind: 'ol', items: [numbered[1]] })
    } else if (heading) {
      blocks.push({ kind: 'heading', text: heading[1] })
    } else {
      blocks.push({ kind: 'paragraph', text: line })
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {blocks.map((block, index) => {
        if (block.kind === 'ul') {
          return (
            <ul key={index} className="flex list-disc flex-col gap-1 pl-4 marker:text-primary">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="pl-0.5 text-sm leading-relaxed text-pretty">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          )
        }
        if (block.kind === 'ol') {
          return (
            <ol key={index} className="flex list-decimal flex-col gap-1 pl-4 marker:font-mono marker:text-xs marker:text-primary">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="pl-0.5 text-sm leading-relaxed text-pretty">
                  {renderInline(item)}
                </li>
              ))}
            </ol>
          )
        }
        if (block.kind === 'heading') {
          return (
            <p key={index} className="pt-1 text-sm font-semibold text-foreground">
              {renderInline(block.text)}
            </p>
          )
        }
        return (
          <p key={index} className="text-sm leading-relaxed text-pretty">
            {renderInline(block.text)}
          </p>
        )
      })}
    </div>
  )
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1.5" aria-hidden="true">
      <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
      <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
      <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
    </span>
  )
}

export function SafetyAssistant() {
  const [transport] = useState(() => new DefaultChatTransport({ api: '/api/assistant' }))
  const { messages, sendMessage, status, error, stop, regenerate, setMessages, clearError } = useChat({ transport })
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const busy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, status])

  const submit = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed || busy) return
    if (error) clearError()
    void sendMessage({ text: trimmed })
    setInput('')
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submit(input)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      // Ignore Enter while a CJK IME is composing; Safari also reports keyCode 229 on the final composition event.
      if (event.nativeEvent.isComposing || event.keyCode === 229) return
      event.preventDefault()
      submit(input)
    }
  }

  const handleClear = () => {
    if (busy) stop()
    setMessages([])
    clearError()
    setInput('')
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Intelligence"
        title="Safety Assistant"
        description="Ask plain-language questions about scams, phishing and what to do if something feels wrong. For content checks, use the scanning modules."
      />

      <DemoNotice text="The Safety Assistant answers with a live AI model through Vercel AI Gateway when available, and falls back to built-in safety guidance otherwise. It cannot scan links, files or accounts — use the scanning modules for that." />

      <div className="grid items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="flex flex-col overflow-hidden">
          <CardHeader className="flex-row items-center justify-between gap-3 border-b border-border/60 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                <Bot className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <CardTitle>Chat with the Safety Assistant</CardTitle>
                <CardDescription className="text-xs">AI-generated guidance — confirm urgent steps with official sources.</CardDescription>
              </div>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={handleClear} disabled={messages.length === 0 && !error}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              New chat
            </Button>
          </CardHeader>

          <div
            ref={scrollRef}
            className="flex max-h-[min(62svh,620px)] min-h-[420px] flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-5"
          >
            <p className="sr-only" role="status" aria-live="polite">
              {status === 'submitted'
                ? 'Assistant is thinking.'
                : status === 'streaming'
                  ? 'Assistant is responding.'
                  : status === 'error'
                    ? 'The assistant could not respond.'
                    : ''}
            </p>

            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </div>
                <div className="flex max-w-md flex-col gap-1.5">
                  <h2 className="text-lg font-semibold tracking-tight text-balance">How can I help you stay safe?</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    Ask about a suspicious message, how phishing works, or what to do if you have already shared
                    information. Start with one of these:
                  </p>
                </div>
                <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                  {SUGGESTED_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => submit(question)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/40 px-3.5 py-3 text-left text-xs leading-relaxed text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none"
                    >
                      <span>{question}</span>
                      <ArrowUpRight
                        className="size-3.5 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((message, index) => {
                  const isLast = index === messages.length - 1
                  const text = message.parts
                    .filter((part) => part.type === 'text')
                    .map((part) => (part.type === 'text' ? part.text : ''))
                    .join('\n')

                  if (message.role === 'user') {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md border border-primary/25 bg-primary/10 px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground">
                          {text}
                        </div>
                      </div>
                    )
                  }

                  return (
                    <div key={message.id} className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                        <ShieldCheck className="size-4" aria-hidden="true" />
                      </span>
                      <div className="max-w-[90%] min-w-0 rounded-2xl rounded-tl-md border border-border/70 bg-background/40 px-4 py-3 text-foreground/90">
                        {text ? <AssistantText text={text} /> : status === 'submitted' && isLast ? <TypingDots /> : null}
                        {isLast && status === 'streaming' ? (
                          <span
                            className="ml-1 inline-block h-4 w-1.5 translate-y-0.5 animate-caret rounded-sm bg-primary"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                    </div>
                  )
                })}

                {status === 'submitted' ? (
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                    </span>
                    <div className="rounded-2xl rounded-tl-md border border-border/70 bg-background/40 px-4 py-2">
                      <TypingDots />
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="border-t border-border/60 p-3.5 sm:p-4">
            {error ? (
              <ErrorState
                className="mb-3"
                title="The assistant couldn’t respond"
                message="The request did not complete. Check your connection and try again — your conversation is still here."
                onRetry={() => regenerate()}
                retryLabel="Retry response"
              />
            ) : null}

            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 rounded-2xl border border-input/80 bg-background/50 p-2 transition-colors focus-within:border-primary/50 focus-within:ring-3 focus-within:ring-primary/15"
            >
              <label htmlFor="assistant-input" className="sr-only">
                Message the Safety Assistant
              </label>
              <textarea
                id="assistant-input"
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about a scam, a suspicious message or what to do next…"
                className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
              />
              {busy ? (
                <Button type="button" variant="outline" size="icon-lg" onClick={stop} aria-label="Stop generating">
                  <Square className="size-3.5" aria-hidden="true" />
                </Button>
              ) : (
                <Button type="submit" size="icon-lg" aria-label="Send message" disabled={!input.trim()}>
                  <Send className="size-4" aria-hidden="true" />
                </Button>
              )}
            </form>
            <p className="mt-2 px-1 text-[11px] leading-relaxed text-muted-foreground">
              Enter to send · Shift + Enter for a new line. Never share passwords or one-time codes with anyone.
            </p>
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Suggested questions</CardTitle>
              <CardDescription>Tap a question to ask it instantly.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1.5 pt-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => submit(question)}
                  disabled={busy}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                  )}
                >
                  <span className="text-pretty">{question}</span>
                  <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>If something has already happened</CardTitle>
              <CardDescription>A quick playbook for the most urgent situations.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-2">
              {ASSISTANT_PLAYBOOK.map((item) => (
                <div key={item.title} className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-2.5">
              <p className="text-sm font-medium">Need to check a specific message or link?</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                The assistant gives general advice only. For content checks, run it through the rule-based scanning modules.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/message-scanner"
                  className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none"
                >
                  Message Scanner
                </Link>
                <Link
                  href="/url-checker"
                  className="rounded-full border border-border/80 bg-secondary/50 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none"
                >
                  URL Checker
                </Link>
                <Link
                  href="/qr-scanner"
                  className="rounded-full border border-border/80 bg-secondary/50 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none"
                >
                  QR Scanner
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
