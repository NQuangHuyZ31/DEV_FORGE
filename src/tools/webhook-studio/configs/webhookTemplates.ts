import type { HmacPreset } from '../types/webhook'

export interface WebhookTemplateOption {
  key: string
  label: string
  preset: HmacPreset
  payload: string
}

export const WEBHOOK_PAYLOAD_TEMPLATES: WebhookTemplateOption[] = [
  {
    key: 'github-push',
    label: 'GitHub Push Event',
    preset: 'github',
    payload: JSON.stringify({ ref: 'refs/heads/main', repository: { full_name: 'org/devforge' }, pusher: { name: 'dev' } }, null, 2),
  },
  {
    key: 'stripe-invoice',
    label: 'Stripe invoice.paid',
    preset: 'stripe',
    payload: JSON.stringify({ id: 'evt_123', type: 'invoice.paid', data: { object: { amount_paid: 4900, currency: 'usd', status: 'paid' } } }, null, 2),
  },
  {
    key: 'slack-event',
    label: 'Slack App Mention',
    preset: 'slack',
    payload: JSON.stringify({ type: 'event_callback', event: { type: 'app_mention', text: 'Deploy status?', user: 'U12345' } }, null, 2),
  },
  {
    key: 'payment-callback',
    label: 'Payment / Order Callback',
    preset: 'none',
    payload: JSON.stringify({ orderCode: 100234, amount: 250000, currency: 'VND', status: 'PAID', paidAt: '2026-12-24T11:30:00Z' }, null, 2),
  },
]
