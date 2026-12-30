'use client'

import { useMemo, useState } from 'react'
import {
  Bell,
  Check,
  Database,
  FlaskConical,
  RotateCcw,
  Save,
  Server,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { useScanStore } from '@/components/providers/scan-store'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { API_BASE_URL, API_ENDPOINTS, IS_BACKEND_CONFIGURED } from '@/lib/api'
import { initialsFor } from '@/lib/format'
import type { AppSettings } from '@/lib/types'

const ROLES = ['Security Analyst', 'IT Administrator', 'Small Business Owner', 'Home User', 'Other']

export function SettingsView() {
  const { hydrated, scans, settings, updateSettings, restoreDemoData, clearScans } = useScanStore()
  // Null until edited, so the form always reflects stored settings once they hydrate.
  const [profileDraft, setProfileDraft] = useState<AppSettings['profile'] | null>(null)
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({})
  const [profileSaved, setProfileSaved] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'restore' | 'clear' | null>(null)
  const [dataMessage, setDataMessage] = useState<string | null>(null)
  const draftProfile = profileDraft ?? settings.profile

  const profileDirty = useMemo(() => {
    return (
      draftProfile.name.trim() !== settings.profile.name ||
      draftProfile.email.trim() !== settings.profile.email ||
      draftProfile.role !== settings.profile.role
    )
  }, [draftProfile, settings.profile])

  const handleProfileChange = (patch: Partial<AppSettings['profile']>) => {
    setProfileDraft({ ...draftProfile, ...patch })
    setProfileSaved(false)
    setProfileErrors({})
  }

  const handleProfileSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const errors: { name?: string; email?: string } = {}
    if (draftProfile.name.trim().length < 2) errors.name = 'Enter your name (at least 2 characters).'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draftProfile.email.trim())) errors.email = 'Enter a valid email address, like name@example.com.'
    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors)
      setProfileSaved(false)
      return
    }
    updateSettings({
      ...settings,
      profile: {
        name: draftProfile.name.trim(),
        email: draftProfile.email.trim(),
        role: draftProfile.role,
      },
    })
    setProfileDraft(null)
    setProfileSaved(true)
  }

  const togglePreference = (key: keyof AppSettings['preferences']) => {
    updateSettings({
      ...settings,
      preferences: { ...settings.preferences, [key]: !settings.preferences[key] },
    })
  }

  const handleRestore = () => {
    restoreDemoData()
    setConfirmAction(null)
    setDataMessage('Demonstration dataset restored. Ten labelled demo scans are back in your history.')
  }

  const handleClear = () => {
    clearScans()
    setConfirmAction(null)
    setDataMessage('Scan history cleared from this browser. You can restore the demonstration data any time.')
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        eyebrow="Workspace"
        title="Profile & Settings"
        description="Manage the profile shown in this workspace, choose how scans are saved, and review the connection to the FastAPI backend."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <CardTitle>Profile</CardTitle>
                <CardDescription>Displayed in the dashboard greeting and the top bar. Demo only — stored in this browser.</CardDescription>
              </div>
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 font-mono text-sm font-semibold text-primary"
              >
                {initialsFor(draftProfile.name || 'ScamShield User')}
              </span>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="profile-name" className="text-xs font-medium text-muted-foreground">
                      Full name
                    </label>
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="profile-name"
                        value={draftProfile.name}
                        onChange={(event) => handleProfileChange({ name: event.target.value })}
                        className="pl-10"
                        autoComplete="name"
                        aria-invalid={profileErrors.name ? true : undefined}
                        aria-describedby={profileErrors.name ? 'profile-name-error' : undefined}
                      />
                    </div>
                    {profileErrors.name ? (
                      <p id="profile-name-error" role="alert" className="text-xs text-destructive">
                        {profileErrors.name}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="profile-email" className="text-xs font-medium text-muted-foreground">
                      Email address
                    </label>
                    <Input
                      id="profile-email"
                      type="email"
                      value={draftProfile.email}
                      onChange={(event) => handleProfileChange({ email: event.target.value })}
                      autoComplete="email"
                      aria-invalid={profileErrors.email ? true : undefined}
                      aria-describedby={profileErrors.email ? 'profile-email-error' : undefined}
                    />
                    {profileErrors.email ? (
                      <p id="profile-email-error" role="alert" className="text-xs text-destructive">
                        {profileErrors.email}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2 sm:max-w-xs">
                    <label htmlFor="profile-role" className="text-xs font-medium text-muted-foreground">
                      Role
                    </label>
                    <Select
                      id="profile-role"
                      value={ROLES.includes(draftProfile.role) ? draftProfile.role : 'Other'}
                      onChange={(event) => handleProfileChange({ role: event.target.value })}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" size="lg" className="px-4" disabled={!profileDirty}>
                    <Save className="size-4" aria-hidden="true" />
                    Save profile
                  </Button>
                  <span aria-live="polite" className="text-xs text-primary">
                    {profileSaved ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="size-3.5" aria-hidden="true" />
                        Profile saved to this browser
                      </span>
                    ) : profileDirty ? (
                      <span className="text-muted-foreground">You have unsaved changes.</span>
                    ) : null}
                  </span>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Scan preferences</CardTitle>
              <CardDescription>Changes apply immediately and are remembered in this browser.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col divide-y divide-border/50 p-0">
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex flex-col gap-0.5">
                  <label htmlFor="pref-autosave" className="text-sm font-medium">
                    Auto-save scans to history
                  </label>
                  <p id="pref-autosave-desc" className="text-xs leading-relaxed text-muted-foreground">
                    Add every completed analysis to Scan History automatically. Turn off to save records manually from each
                    result panel.
                  </p>
                </div>
                <Switch
                  id="pref-autosave"
                  checked={settings.preferences.autoSaveScans}
                  onCheckedChange={() => togglePreference('autoSaveScans')}
                  aria-describedby="pref-autosave-desc"
                />
              </div>
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex flex-col gap-0.5">
                  <label htmlFor="pref-alerts" className="text-sm font-medium">
                    High-risk email alerts
                  </label>
                  <p id="pref-alerts-desc" className="text-xs leading-relaxed text-muted-foreground">
                    Flag malicious results for notification. Delivery is handled by the FastAPI backend once connected — in
                    demo mode this preference is only stored.
                  </p>
                </div>
                <Switch
                  id="pref-alerts"
                  checked={settings.preferences.emailAlerts}
                  onCheckedChange={() => togglePreference('emailAlerts')}
                  aria-describedby="pref-alerts-desc"
                />
              </div>
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="flex flex-col gap-0.5">
                  <label htmlFor="pref-banners" className="text-sm font-medium">
                    Show demonstration-data banners
                  </label>
                  <p id="pref-banners-desc" className="text-xs leading-relaxed text-muted-foreground">
                    Display the demo notice above each scanning module. The sidebar status always confirms demo mode.
                  </p>
                </div>
                <Switch
                  id="pref-banners"
                  checked={settings.preferences.showDemoBanners}
                  onCheckedChange={() => togglePreference('showDemoBanners')}
                  aria-describedby="pref-banners-desc"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data &amp; privacy</CardTitle>
              <CardDescription>
                Scan history and preferences are stored in this browser&apos;s local storage for the demonstration.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/30 px-4 py-3">
                <Database className="size-4 shrink-0 text-cyan" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{hydrated ? scans.length : '…'}</span> scan record
                  {!hydrated || scans.length === 1 ? '' : 's'} stored in this browser
                </p>
              </div>

              {confirmAction ? (
                <div
                  role="alertdialog"
                  aria-label={confirmAction === 'restore' ? 'Confirm restoring demonstration data' : 'Confirm clearing scan history'}
                  className="flex flex-col gap-3 rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-4"
                >
                  <p className="text-sm leading-relaxed text-foreground">
                    {confirmAction === 'restore'
                      ? 'Replace the current history with the ten demonstration scans? Your saved scans in this browser will be overwritten.'
                      : 'Delete every saved scan from this browser? This cannot be undone.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={confirmAction === 'restore' ? handleRestore : handleClear}
                    >
                      {confirmAction === 'restore' ? 'Yes, restore demo data' : 'Yes, delete all scans'}
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmAction(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="lg" onClick={() => setConfirmAction('restore')} disabled={!hydrated}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Restore demonstration data
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => setConfirmAction('clear')}
                    disabled={!hydrated || scans.length === 0}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Clear scan history
                  </Button>
                </div>
              )}

              <p aria-live="polite" className="text-xs text-primary">
                {dataMessage}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2">
                  <Server className="size-4 text-cyan" aria-hidden="true" />
                  Backend integration
                </CardTitle>
                <Badge tone={IS_BACKEND_CONFIGURED ? 'cyan' : 'primary'}>{IS_BACKEND_CONFIGURED ? 'FastAPI connected' : 'Demo mode'}</Badge>
              </div>
              <CardDescription>
                The interface is ready for a Python FastAPI analysis service. Set one environment variable to switch every
                module from local rules to your API.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">Environment variable</p>
                <code className="block rounded-xl border border-border/60 bg-background/50 px-3.5 py-3 font-mono text-[11px] leading-relaxed break-all text-foreground/90">
                  NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
                </code>
                {IS_BACKEND_CONFIGURED ? (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Active base URL: <span className="font-mono text-cyan">{API_BASE_URL}</span>. Every scan is POSTed to the
                    endpoints below; failures appear as retryable error states in each module.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Add the variable to your environment (or <span className="font-mono">.env.local</span>) and restart the dev
                    server. Until then, scans run through the built-in demonstration rules.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">Endpoints</p>
                <ul className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-background/25">
                  {API_ENDPOINTS.map((endpoint) => (
                    <li key={endpoint.kind} className="flex flex-col gap-0.5 px-3.5 py-2.5">
                      <span className="flex items-center gap-2 font-mono text-[11px] text-foreground/90">
                        <span className="rounded border border-cyan/30 bg-cyan/10 px-1.5 py-0.5 text-[9px] tracking-wider text-cyan uppercase">
                          POST
                        </span>
                        {endpoint.endpoint}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">body {endpoint.body}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Each endpoint should return the <span className="font-mono text-foreground/80">AnalysisResult</span> JSON
                shape: <span className="font-mono text-foreground/80">verdict</span>,{' '}
                <span className="font-mono text-foreground/80">classification</span>,{' '}
                <span className="font-mono text-foreground/80">riskLevel</span>,{' '}
                <span className="font-mono text-foreground/80">score</span>,{' '}
                <span className="font-mono text-foreground/80">summary</span>,{' '}
                <span className="font-mono text-foreground/80">indicators[]</span>,{' '}
                <span className="font-mono text-foreground/80">checks[]</span> and{' '}
                <span className="font-mono text-foreground/80">recommendations[]</span>.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="size-4 text-cyan" aria-hidden="true" />
                How the demo engine works
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="flex flex-col gap-2.5">
                {[
                  'Transparent pattern checks and URL structure heuristics, run on this device.',
                  'Scores are weighted rule totals (0–100) — not machine-learning predictions.',
                  'No live blocklists, reputation services or reputation lookups are queried.',
                  'Screenshots, QR images and message text never leave the browser in demo mode.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="flex items-start gap-2 rounded-xl border border-border/60 bg-background/30 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                <Bell className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>
                  ScamShield&apos;s guidance is educational. For suspected fraud, contact your bank and local authorities
                  through official channels.
                </span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
