import type { Metadata } from 'next'
import { SettingsView } from '@/components/settings/settings-view'

export const metadata: Metadata = {
  title: 'Profile & Settings',
  description: 'Manage your ScamShield profile, scan preferences and FastAPI backend connection.',
}

export default function SettingsPage() {
  return <SettingsView />
}
