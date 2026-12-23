import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type { AlertWebhookItem, SentryIssueItem, SentryKeyItem, SentryProjectItem, SentryStatus, UptimeMonitorItem, WebhookChannel, WebhookEventCategory } from '../types/ops'

export const opsApi = {
  async listMonitors(): Promise<UptimeMonitorItem[]> {
    const r = await authHttp.get<ApiEnvelope<UptimeMonitorItem[]>>('/integrations/ops/monitors')
    return r.data.data
  },
  async saveMonitor(name: string, url: string): Promise<UptimeMonitorItem> {
    const r = await authHttp.post<ApiEnvelope<UptimeMonitorItem>>('/integrations/ops/save-monitor', { name, url })
    return r.data.data
  },
  async checkMonitor(id: number): Promise<UptimeMonitorItem> {
    const r = await authHttp.post<ApiEnvelope<UptimeMonitorItem>>('/integrations/ops/check-monitor', { id })
    return r.data.data
  },
  async deleteMonitor(id: number): Promise<void> {
    await authHttp.post('/integrations/ops/delete-monitor', { id })
  },
  async sentryStatus(): Promise<SentryStatus> {
    const r = await authHttp.get<ApiEnvelope<SentryStatus>>('/integrations/ops/sentry-status')
    return r.data.data
  },
  async connectSentry(token: string, orgSlug: string, baseUrl: string): Promise<SentryStatus> {
    const r = await authHttp.post<ApiEnvelope<SentryStatus>>('/integrations/ops/connect-sentry', { token, org_slug: orgSlug, base_url: baseUrl })
    return r.data.data
  },
  async disconnectSentry(): Promise<void> {
    await authHttp.post('/integrations/ops/disconnect-sentry')
  },
  async sentryProjects(): Promise<SentryProjectItem[]> {
    const r = await authHttp.get<ApiEnvelope<SentryProjectItem[]>>('/integrations/ops/sentry-projects')
    return r.data.data
  },
  async sentryIssues(project: string, status: string): Promise<SentryIssueItem[]> {
    const r = await authHttp.get<ApiEnvelope<SentryIssueItem[]>>('/integrations/ops/sentry-issues', { params: { project, status } })
    return r.data.data
  },
  async updateSentryIssue(issueId: string, status: string): Promise<void> {
    await authHttp.post('/integrations/ops/update-sentry-issue', { issue_id: issueId, status })
  },
  async notifySentry(project: string): Promise<{ count: number }> {
    const r = await authHttp.post<ApiEnvelope<{ count: number }>>('/integrations/ops/notify-sentry', { project })
    return r.data.data
  },
  async saveSentrySdk(frontendDsn: string | null, sdkEnabled: boolean): Promise<{ sdk_enabled: boolean; frontend_dsn: string | null }> {
    const r = await authHttp.post<ApiEnvelope<{ sdk_enabled: boolean; frontend_dsn: string | null }>>('/integrations/ops/save-sentry-sdk', {
      frontend_dsn: frontendDsn,
      sdk_enabled: sdkEnabled,
    })
    return r.data.data
  },
  async sentryKeys(project: string): Promise<SentryKeyItem[]> {
    const r = await authHttp.get<ApiEnvelope<SentryKeyItem[]>>('/integrations/ops/sentry-keys', { params: { project } })
    return r.data.data
  },
  async rotateSentryWebhook(): Promise<{ webhook_url: string }> {
    const r = await authHttp.post<ApiEnvelope<{ webhook_url: string }>>('/integrations/ops/rotate-sentry-webhook')
    return r.data.data
  },
  async listWebhooks(): Promise<AlertWebhookItem[]> {
    const r = await authHttp.get<ApiEnvelope<AlertWebhookItem[]>>('/integrations/ops/webhooks')
    return r.data.data
  },
  async saveWebhook(payload: { name: string; channel: WebhookChannel; target: string; chat_id?: string; notify_on_down: boolean; events: WebhookEventCategory[] }): Promise<AlertWebhookItem> {
    const r = await authHttp.post<ApiEnvelope<AlertWebhookItem>>('/integrations/ops/save-webhook', payload)
    return r.data.data
  },
  async updateWebhookConfig(id: number, payload: { notify_on_down: boolean; events: WebhookEventCategory[] }): Promise<AlertWebhookItem> {
    const r = await authHttp.post<ApiEnvelope<AlertWebhookItem>>('/integrations/ops/update-webhook-config', { id, ...payload })
    return r.data.data
  },
  async deleteWebhook(id: number): Promise<void> {
    await authHttp.post('/integrations/ops/delete-webhook', { id })
  },
  async toggleWebhook(id: number, enabled: boolean): Promise<AlertWebhookItem> {
    const r = await authHttp.post<ApiEnvelope<AlertWebhookItem>>('/integrations/ops/toggle-webhook', { id, enabled })
    return r.data.data
  },
  async sendWebhook(id: number, title: string, message: string): Promise<void> {
    await authHttp.post('/integrations/ops/send-webhook', { id, title, message })
  },
}
