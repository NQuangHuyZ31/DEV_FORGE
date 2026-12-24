import type { HmacPreset } from '../types/webhook'

export interface HmacPresetOption {
  value: HmacPreset
  label: string
  headerName: string
  hintKey: string
}

export const HMAC_PRESET_OPTIONS: HmacPresetOption[] = [
  { value: 'none', label: 'No Signature (Plain)', headerName: '', hintKey: 'webhookStudio.hintNone' },
  { value: 'github', label: 'GitHub (X-Hub-Signature-256)', headerName: 'X-Hub-Signature-256', hintKey: 'webhookStudio.hintGithub' },
  { value: 'stripe', label: 'Stripe (Stripe-Signature)', headerName: 'Stripe-Signature', hintKey: 'webhookStudio.hintStripe' },
  { value: 'shopify', label: 'Shopify (X-Shopify-Hmac-Sha256)', headerName: 'X-Shopify-Hmac-Sha256', hintKey: 'webhookStudio.hintShopify' },
  { value: 'slack', label: 'Slack (X-Slack-Signature)', headerName: 'X-Slack-Signature', hintKey: 'webhookStudio.hintSlack' },
  { value: 'svix', label: 'Svix / Standard Webhooks (svix-signature)', headerName: 'svix-signature', hintKey: 'webhookStudio.hintSvix' },
  { value: 'custom', label: 'Custom HMAC-SHA256', headerName: 'X-Webhook-Signature', hintKey: 'webhookStudio.hintCustom' },
]

export const MOCK_STATUS_OPTIONS = [
  { value: 200, label: '200 OK' },
  { value: 201, label: '201 Created' },
  { value: 202, label: '202 Accepted' },
  { value: 204, label: '204 No Content' },
  { value: 400, label: '400 Bad Request' },
  { value: 401, label: '401 Unauthorized' },
  { value: 404, label: '404 Not Found' },
  { value: 500, label: '500 Internal Server Error' },
]

export const MOCK_CONTENT_TYPES = [
  { value: 'application/json', label: 'application/json' },
  { value: 'text/plain', label: 'text/plain' },
  { value: 'application/xml', label: 'application/xml' },
  { value: 'text/html', label: 'text/html' },
]

export const WEBHOOK_HTTP_METHODS = [
  { value: 'POST', label: 'POST' },
  { value: 'PUT', label: 'PUT' },
  { value: 'PATCH', label: 'PATCH' },
  { value: 'DELETE', label: 'DELETE' },
  { value: 'GET', label: 'GET' },
]

export const DEFAULT_WEBHOOK_PAYLOAD = JSON.stringify(
  {
    event: 'order.completed',
    id: 'evt_1234567890',
    data: { amount: 4900, currency: 'usd', status: 'paid' },
  },
  null,
  2,
)
