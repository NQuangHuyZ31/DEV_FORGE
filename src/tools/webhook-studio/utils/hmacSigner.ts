import type { HmacPreset, WebhookRequestItem } from '../types/webhook'

export interface SignedHeaderResult {
  headerName: string
  headerValue: string
  timestamp?: number
}

interface HmacStrategy {
  sign: (secret: string, rawBody: string, customHeader: string, timestampSec: number) => Promise<SignedHeaderResult>
  verify: (secret: string, rawBody: string, received: string) => Promise<{ valid: boolean; expected: string }>
}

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
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return crypto.subtle.sign('HMAC', key, enc.encode(payload))
}

const HMAC_STRATEGIES: Record<HmacPreset, HmacStrategy> = {
  none: {
    sign: async () => ({ headerName: '', headerValue: '' }),
    verify: async () => ({ valid: true, expected: '' }),
  },
  github: {
    sign: async (secret, rawBody) => ({
      headerName: 'X-Hub-Signature-256',
      headerValue: `sha256=${toHex(await hmacSha256Raw(secret, rawBody))}`,
    }),
    verify: async (secret, rawBody, received) => {
      const expected = (await HMAC_STRATEGIES.github.sign(secret, rawBody, '', 0)).headerValue
      return { valid: received.trim() === expected, expected }
    },
  },
  stripe: {
    sign: async (secret, rawBody, _custom, ts) => ({
      headerName: 'Stripe-Signature',
      headerValue: `t=${ts},v1=${toHex(await hmacSha256Raw(secret, `${ts}.${rawBody}`))}`,
      timestamp: ts,
    }),
    verify: async (secret, rawBody, received) => {
      const trimmed = received.trim()
      const tsMatch = /(?:^|,)t=(\d+)/.exec(trimmed)
      const ts = tsMatch ? Number(tsMatch[1]) : Math.floor(Date.now() / 1000)
      const expected = (await HMAC_STRATEGIES.stripe.sign(secret, rawBody, '', ts)).headerValue
      const v1Match = /(?:^|,)v1=([a-fA-F0-9]+)/.exec(trimmed)
      const expV1 = /(?:^|,)v1=([a-fA-F0-9]+)/.exec(expected)?.[1] ?? ''
      return { valid: Boolean(v1Match && expV1 && v1Match[1].toLowerCase() === expV1.toLowerCase()), expected }
    },
  },
  shopify: {
    sign: async (secret, rawBody) => ({
      headerName: 'X-Shopify-Hmac-Sha256',
      headerValue: toBase64(await hmacSha256Raw(secret, rawBody)),
    }),
    verify: async (secret, rawBody, received) => {
      const expected = (await HMAC_STRATEGIES.shopify.sign(secret, rawBody, '', 0)).headerValue
      return { valid: received.trim() === expected, expected }
    },
  },
  slack: {
    sign: async (secret, rawBody, _custom, ts) => ({
      headerName: 'X-Slack-Signature',
      headerValue: `v0=${toHex(await hmacSha256Raw(secret, `v0:${ts}:${rawBody}`))}`,
      timestamp: ts,
    }),
    verify: async (secret, rawBody, received) => {
      const expected = (await HMAC_STRATEGIES.slack.sign(secret, rawBody, '', Math.floor(Date.now() / 1000))).headerValue
      return { valid: received.trim().toLowerCase() === expected.toLowerCase(), expected }
    },
  },
  svix: {
    sign: async (secret, rawBody, _custom, ts) => ({
      headerName: 'svix-signature',
      headerValue: `v1,${toBase64(await hmacSha256Raw(secret, `${ts}.${rawBody}`))}`,
      timestamp: ts,
    }),
    verify: async (secret, rawBody, received) => {
      const expected = (await HMAC_STRATEGIES.svix.sign(secret, rawBody, '', Math.floor(Date.now() / 1000))).headerValue
      return { valid: received.trim() === expected, expected }
    },
  },
  custom: {
    sign: async (secret, rawBody, customHeader) => ({
      headerName: customHeader.trim() || 'X-Webhook-Signature',
      headerValue: `sha256=${toHex(await hmacSha256Raw(secret, rawBody))}`,
    }),
    verify: async (secret, rawBody, received) => {
      const trimmed = received.trim()
      const expected = (await HMAC_STRATEGIES.custom.sign(secret, rawBody, 'X-Webhook-Signature', 0)).headerValue
      const valid = trimmed.startsWith('sha256=')
        ? trimmed === expected
        : trimmed.toLowerCase() === expected.replace(/^sha256=/, '').toLowerCase()
      return { valid, expected }
    },
  },
}

export function generateWebhookSignature(
  preset: HmacPreset,
  secret: string,
  rawBody: string,
  customHeader = 'X-Webhook-Signature',
  timestampSec = Math.floor(Date.now() / 1000),
): Promise<SignedHeaderResult> {
  return HMAC_STRATEGIES[preset].sign(secret, rawBody, customHeader, timestampSec)
}

export function verifyWebhookSignature(
  preset: HmacPreset,
  secret: string,
  rawBody: string,
  receivedSignature: string,
): Promise<{ valid: boolean; expected: string }> {
  return HMAC_STRATEGIES[preset].verify(secret, rawBody, receivedSignature)
}

export function buildCurlCommand(url: string, req: WebhookRequestItem): string {
  const clean = (val: string) => val.replace(/[\r\n]+/g, ' ').replace(/'/g, "'\\''")
  const headerFlags = Object.entries(req.headers)
    .filter(([k]) => !['host', 'content-length', 'connection', 'cookie'].includes(k.toLowerCase()))
    .slice(0, 12)
    .map(([k, v]) => `-H '${clean(k)}: ${clean(v)}'`)
    .join(' \\\n  ')
  const bodyFlag = req.body ? ` \\\n  -d '${req.body.replace(/'/g, "'\\''")}'` : ''
  return `curl -X ${req.method} '${clean(url)}'${headerFlags ? ` \\\n  ${headerFlags}` : ''}${bodyFlag}`
}

export function detectSignatureFromHeaders(headers: Record<string, string>): { preset: HmacPreset; receivedSignature: string } {
  const lowerMap = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
  if (lowerMap['x-hub-signature-256']) return { preset: 'github', receivedSignature: lowerMap['x-hub-signature-256'] }
  if (lowerMap['stripe-signature']) return { preset: 'stripe', receivedSignature: lowerMap['stripe-signature'] }
  if (lowerMap['x-shopify-hmac-sha256']) return { preset: 'shopify', receivedSignature: lowerMap['x-shopify-hmac-sha256'] }
  if (lowerMap['x-webhook-signature']) return { preset: 'custom', receivedSignature: lowerMap['x-webhook-signature'] }
  return { preset: 'custom', receivedSignature: '' }
}
