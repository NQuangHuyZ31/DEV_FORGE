import { downloadBlob } from '@/core/utils/file'

export type QrContentType = 'url' | 'wifi' | 'email' | 'phone'
export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H'

export interface QrPayloadInput {
  type: QrContentType
  text: string
  wifiSsid: string
  wifiPassword: string
  wifiEncryption: 'WPA' | 'WEP' | 'nopass'
  wifiHidden: boolean
  emailTo: string
  emailSubject: string
  emailBody: string
  phone: string
}

function escapeWifi(val: string): string {
  return val.replace(/([\\;,:"])/g, '\\$1')
}

export function buildQrPayload(input: QrPayloadInput): string {
  switch (input.type) {
    case 'url':
      return input.text.trim()
    case 'wifi': {
      const ssid = escapeWifi(input.wifiSsid.trim())
      if (!ssid) return ''
      const pass = input.wifiEncryption === 'nopass' ? '' : `;P:${escapeWifi(input.wifiPassword)}`
      const hidden = input.wifiHidden ? ';H:true' : ''
      return `WIFI:T:${input.wifiEncryption};S:${ssid}${pass}${hidden};;`
    }
    case 'email': {
      const to = input.emailTo.trim()
      if (!to) return ''
      const params = new URLSearchParams()
      if (input.emailSubject.trim()) params.set('subject', input.emailSubject.trim())
      if (input.emailBody.trim()) params.set('body', input.emailBody.trim())
      const qs = params.toString()
      return qs ? `mailto:${to}?${qs}` : `mailto:${to}`
    }
    case 'phone': {
      const num = input.phone.trim()
      return num ? `tel:${num}` : ''
    }
  }
}

export function downloadQrSvg(svgEl: SVGSVGElement | null, filename = 'devforge-qr.svg'): boolean {
  if (!svgEl) return false
  const serialized = new XMLSerializer().serializeToString(svgEl)
  const xml = serialized.startsWith('<?xml') ? serialized : `<?xml version="1.0" encoding="UTF-8"?>\n${serialized}`
  downloadBlob(xml, filename, 'image/svg+xml;charset=utf-8')
  return true
}

export function downloadQrPng(canvasEl: HTMLCanvasElement | null, filename = 'devforge-qr.png'): boolean {
  if (!canvasEl) return false
  if (typeof canvasEl.toBlob === 'function') {
    canvasEl.toBlob((blob) => {
      if (blob) downloadBlob(blob, filename, 'image/png')
    }, 'image/png')
    return true
  }
  return false
}
