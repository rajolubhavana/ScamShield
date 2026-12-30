import {
  Bot,
  Globe,
  History,
  LayoutDashboard,
  Link2,
  MessageSquareText,
  QrCode,
  ScanText,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  description: string
}

export interface NavSection {
  label: string
  items: NavItem[]
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [
      {
        href: '/',
        label: 'Dashboard',
        icon: LayoutDashboard,
        description: 'Workspace overview and recent activity',
      },
    ],
  },
  {
    label: 'Scan',
    items: [
      {
        href: '/message-scanner',
        label: 'Message Scanner',
        icon: MessageSquareText,
        description: 'Check SMS, WhatsApp and email messages for scam indicators',
      },
      {
        href: '/screenshot-analyzer',
        label: 'Screenshot Analyzer',
        icon: ScanText,
        description: 'Extract text from a screenshot and analyse it',
      },
      {
        href: '/qr-scanner',
        label: 'QR Scanner',
        icon: QrCode,
        description: 'Decode a QR image and check where it leads',
      },
      {
        href: '/url-checker',
        label: 'URL Checker',
        icon: Link2,
        description: 'Inspect a link for phishing and technical red flags',
      },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      {
        href: '/scam-map',
        label: 'Scam Alert Map',
        icon: Globe,
        description: 'Demonstration report hotspots and trending scam categories',
      },
      {
        href: '/assistant',
        label: 'Safety Assistant',
        icon: Bot,
        description: 'Ask questions about scams and staying safe online',
      },
    ],
  },
  {
    label: 'Workspace',
    items: [
      {
        href: '/history',
        label: 'Scan History',
        icon: History,
        description: 'Search, filter and review every saved scan',
      },
      {
        href: '/settings',
        label: 'Profile & Settings',
        icon: Settings,
        description: 'Profile, preferences and backend connection',
      },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((section) => section.items)

export function findNavLocation(pathname: string): { section: NavSection; item: NavItem } | null {
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      const active = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)
      if (active) return { section, item }
    }
  }
  return null
}
