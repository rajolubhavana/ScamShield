import type { Metadata } from 'next'
import { SafetyAssistant } from '@/components/assistant/safety-assistant'

export const metadata: Metadata = {
  title: 'Safety Assistant',
  description: 'Ask plain-language questions about scams, phishing and staying safe online.',
}

export default function SafetyAssistantPage() {
  return <SafetyAssistant />
}
