import { describe, expect, it } from 'vitest'
import { buildCurlCommand, detectSignatureFromHeaders, generateWebhookSignature, verifyWebhookSignature } from '../utils/hmacSigner'

describe('hmacSigner', () => {
  it('generates and verifies GitHub SHA-256 signature', async () => {
    const body = '{"action":"opened"}'
    const sig = await generateWebhookSignature('github', 'my-secret', body)
    expect(sig.headerName).toBe('X-Hub-Signature-256')
    expect(sig.headerValue.startsWith('sha256=')).toBe(true)

    const ok = await verifyWebhookSignature('github', 'my-secret', body, sig.headerValue)
    expect(ok.valid).toBe(true)

    const bad = await verifyWebhookSignature('github', 'wrong-secret', body, sig.headerValue)
    expect(bad.valid).toBe(false)
  })

  it('returns empty header when preset is none', async () => {
    const sig = await generateWebhookSignature('none', '', '{"ping":1}')
    expect(sig.headerName).toBe('')
    expect(sig.headerValue).toBe('')
  })

  it('generates and verifies Stripe timestamped signature', async () => {
    const body = '{"id":"evt_1"}'
    const sig = await generateWebhookSignature('stripe', 'whsec_123', body, 'Stripe-Signature', 1700000000)
    expect(sig.headerName).toBe('Stripe-Signature')
    expect(sig.headerValue).toContain('t=1700000000,v1=')

    const ok = await verifyWebhookSignature('stripe', 'whsec_123', body, sig.headerValue)
    expect(ok.valid).toBe(true)
  })

  it('generates and verifies Shopify base64 HMAC', async () => {
    const body = '{"order_id":42}'
    const sig = await generateWebhookSignature('shopify', 'shop_secret', body)
    expect(sig.headerName).toBe('X-Shopify-Hmac-Sha256')
    const ok = await verifyWebhookSignature('shopify', 'shop_secret', body, sig.headerValue)
    expect(ok.valid).toBe(true)
  })

  it('builds a clean cURL command from captured request', () => {
    const cmd = buildCurlCommand('https://example.com/hook', {
      id: 1,
      endpoint_id: 1,
      method: 'POST',
      ip_address: '1.2.3.4',
      headers: { 'Content-Type': 'application/json', Host: 'example.com' },
      query_params: {},
      body: '{"ok":true}',
      content_type: 'application/json',
      size_bytes: 11,
      received_at: null,
    })
    expect(cmd).toContain("curl -X POST 'https://example.com/hook'")
    expect(cmd).toContain("-H 'Content-Type: application/json'")
    expect(cmd).not.toContain('Host:')
    expect(cmd).toContain(`-d '{"ok":true}'`)
  })

  it('generates Slack/Svix signatures and detects preset from headers', async () => {
    const slack = await generateWebhookSignature('slack', 'slack_sec', '{"text":"hi"}', '', 1700000000)
    expect(slack.headerName).toBe('X-Slack-Signature')
    expect(slack.headerValue.startsWith('v0=')).toBe(true)

    const svix = await generateWebhookSignature('svix', 'svix_sec', '{"type":"ping"}', '', 1700000000)
    expect(svix.headerName).toBe('svix-signature')
    expect(svix.headerValue.startsWith('v1,')).toBe(true)

    expect(detectSignatureFromHeaders({ 'X-Hub-Signature-256': 'sha256=abc' })).toEqual({
      preset: 'github',
      receivedSignature: 'sha256=abc',
    })
  })
})
