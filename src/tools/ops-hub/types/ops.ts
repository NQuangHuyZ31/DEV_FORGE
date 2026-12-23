export type WebhookChannel = 'slack' | 'discord' | 'telegram'
export type WebhookEventCategory = 'uptime' | 'ssl' | 'deploy' | 'sentry'

export const WEBHOOK_EVENT_DEFS: Array<{ value: WebhookEventCategory; labelKey: string }> = [
  { value: 'uptime', labelKey: 'opsHub.evtUptime' },
  { value: 'ssl', labelKey: 'opsHub.evtSsl' },
  { value: 'deploy', labelKey: 'opsHub.evtDeploy' },
  { value: 'sentry', labelKey: 'opsHub.evtSentry' },
]

export interface UptimeMonitorItem {
  id: number
  name: string
  url: string
  last_status_code: number | null
  last_latency_ms: number | null
  ssl_expires_at: string | null
  is_up: boolean | null
  last_error: string | null
  last_checked_at: string | null
}

export interface SentryStatus {
  connected: boolean
  org_slug: string | null
  base_url: string | null
  sdk_enabled?: boolean
  frontend_dsn?: string | null
  webhook_url?: string | null
  last_webhook_at?: string | null
}

export interface SentryKeyItem {
  id: string
  name: string
  dsn: string
}

export interface SentryProjectItem {
  id: string
  slug: string
  name: string
  platform: string
}

export interface SentryIssueItem {
  id: string
  shortId: string
  title: string
  culprit: string
  level: string
  status: string
  count: string
  userCount: number
  lastSeen: string
  permalink: string
}

export interface AlertWebhookItem {
  id: number
  name: string
  channel: WebhookChannel
  chat_id: string | null
  notify_on_down: boolean
  events: WebhookEventCategory[]
  is_active: boolean
}
