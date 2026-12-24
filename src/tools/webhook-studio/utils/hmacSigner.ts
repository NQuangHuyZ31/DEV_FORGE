import type { HmacPreset, WebhookRequestItem } from '../types/webhook'

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

async function hmacSha256Raw(secret: string, payload: string): Promise<ArrayBuffer> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return crypto.subtle.sign('HMAC', key, enc.encode(payload))
}

export interface SignedHeaderResult {
  headerName: string
  headerValue: string
  timestamp?: number
}

export async function generateWebhookSignature(
  preset: HmacPreset,
  secret: string,
  rawBody: string,
  customHeader = 'X-Webhook-Signature',
  timestampSec = Math.floor(Date.now() / 1000),
): Promise<SignedHeaderResult> {
  if (preset === 'stripe') {
    const signedPayload = `${timestampSec}.${rawBody}`
    const hex = toHex(await hmacSha256Raw(secret, signedPayload))
    return { headerName: 'Stripe-Signature', headerValue: `t=${timestampSec},v1=${hex}`, timestamp: timestampSec }
  }
  if (preset === 'shopify') {
    const b64 = toBase64(await hmacSha256Raw(secret, rawBody))
    return { headerName: 'X-Shopify-Hmac-Sha256', headerValue: b64 }
  }
  const hex = toHex(await hmacSha256Raw(secret, rawBody))
  if (preset === 'github') {
    return { headerName: 'X-Hub-Signature-256', headerValue: `sha256=${hex}` }
  }
  return { headerName: customHeader.trim() || 'X-Webhook-Signature', headerValue: `sha256=${hex}` }
}

export async function verifyWebhookSignature(
  preset: HmacPreset,
  secret: string,
  rawBody: string,
  receivedSignature: string,
): Promise<{ valid: boolean; expected: string }> {
  const trimmed = receivedSignature.trim()
  if (preset === 'stripe') {
    const match = /(?:^|,)t=(\d+)/.exec(trimmed)
    const ts = match ? Number(match[1]) : Math.floor(Date.now() / 1000)
    const expected = (await generateWebhookSignature('stripe', secret, rawBody, 'Stripe-Signature', ts)).headerValue
    const v1Match = /(?:^|,)v1=([a-fA-F0-9]+)/.exec(trimmed)
    const expV1 = /(?:^|,)v1=([a-fA-F0-9]+)/.exec(expected)?.[1] ?? ''
    return { valid: Boolean(v1Match && expV1 && v1Match[1].toLowerCase() === expV1.toLowerCase()), expected }
  }
  const expected = (await generateWebhookSignature(preset, secret, rawBody)).headerValue
  if (preset === 'custom' && !trimmed.startsWith('sha256=')) {
    return { valid: trimmed.toLowerCase() === expected.replace(/^sha256=/, '').toLowerCase(), expected }
  }
  return { valid: trimmed === expected, expected }
}

export function buildCurlCommand(url: string, req: WebhookRequestItem): string {
  const headerFlags = Object.entries(req.headers)
    .filter(([k]) => !['host', 'content-length', 'connection'].includes(k.toLowerCase()))
    .slice(0, 12)
    .map(([k, v]) => `-H '${k}: ${v.replace(/'/g, "'\\''")}'`)
    .join(' \\\n  ')
  const bodyFlag = req.body ? ` \\\n  -d '${req.body.replace(/'/g, "'\\''")}'` : ''
  return `curl -X ${req.method} '${url}'${headerFlags ? ` \\\n  ${headerFlags}` : ''}${bodyFlag}`
}
