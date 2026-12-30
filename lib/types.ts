export type ScanType = 'message' | 'screenshot' | 'qr' | 'url'

export type Verdict = 'safe' | 'suspicious' | 'malicious'

export type RiskLevel = 'low' | 'medium' | 'high'

export type MessageSource = 'sms' | 'whatsapp' | 'email'

export type IndicatorCategory =
  | 'urgency'
  | 'credential'
  | 'financial'
  | 'threat'
  | 'impersonation'
  | 'link'
  | 'secrecy'
  | 'formatting'
  | 'contact'

export interface Indicator {
  id: string
  label: string
  category: IndicatorCategory
  detail: string
  weight: number
}

export type CheckStatus = 'pass' | 'warn' | 'fail'

export interface UrlCheck {
  id: string
  label: string
  status: CheckStatus
  detail: string
  weight: number
}

export type AnalysisEngine = 'demo-rules' | 'fastapi'

export interface ModelFeature {
  feature: string
  contribution: number
}

export interface AnalysisResult {
  kind: ScanType
  verdict: Verdict
  classification: string
  riskLevel: RiskLevel
  score?: number
  summary: string
  indicators: Indicator[]
  checks?: UrlCheck[]
  recommendations: string[]
  source?: MessageSource
  extracted?: string
  engine: AnalysisEngine
  analyzedAt: string
  features?: ModelFeature[]
}

export interface ScanRecord {
  id: string
  type: ScanType
  preview: string
  source?: MessageSource
  verdict: Verdict
  riskLevel: RiskLevel
  score?: number
  classification: string
  createdAt: string
  engine: AnalysisEngine
  summary?: string
  indicators?: Indicator[]
}

export interface UserProfile {
  name: string
  email: string
  role: string
}

export interface Preferences {
  autoSaveScans: boolean
  emailAlerts: boolean
  showDemoBanners: boolean
}

export interface AppSettings {
  profile: UserProfile
  preferences: Preferences
}
