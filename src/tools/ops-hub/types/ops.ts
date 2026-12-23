export type WebhookChannel = 'slack' | 'discord' | 'telegram'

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
  is_active: boolean
}
