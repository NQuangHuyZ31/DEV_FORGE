import { describe, expect, it } from 'vitest'
import { buildQrPayload, type QrPayloadInput } from '../utils/urlQr'

const baseInput: QrPayloadInput = {
  type: 'url',
  text: 'https://devforge.app',
  wifiSsid: '',
  wifiPassword: '',
  wifiEncryption: 'WPA',
  wifiHidden: false,
  emailTo: '',
  emailSubject: '',
  emailBody: '',
  phone: '',
}

describe('buildQrPayload', () => {
  it('formats URL/Text, Email, and Phone payloads cleanly', () => {
    expect(buildQrPayload(baseInput)).toBe('https://devforge.app')
    expect(buildQrPayload({ ...baseInput, type: 'email', emailTo: 'hi@dev.io', emailSubject: 'Hello' })).toBe(
      'mailto:hi@dev.io?subject=Hello',
    )
    expect(buildQrPayload({ ...baseInput, type: 'phone', phone: '+84901234567' })).toBe('tel:+84901234567')
  })

  it('escapes special characters in WiFi QR payloads and handles nopass', () => {
    expect(
      buildQrPayload({
        ...baseInput,
        type: 'wifi',
        wifiSsid: 'Office;Net',
        wifiPassword: 'p:w\\1',
        wifiEncryption: 'WPA',
        wifiHidden: true,
      }),
    ).toBe('WIFI:T:WPA;S:Office\\;Net;P:p\\:w\\\\1;H:true;;')

    expect(
      buildQrPayload({ ...baseInput, type: 'wifi', wifiSsid: 'Guest', wifiPassword: 'ignored', wifiEncryption: 'nopass' }),
    ).toBe('WIFI:T:nopass;S:Guest;;')
  })
})
