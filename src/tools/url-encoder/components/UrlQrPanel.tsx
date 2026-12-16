import React, { useMemo, useState } from 'react'
import { Card, Col, Input, InputNumber, Row, Segmented, Select, Space, Switch, Typography } from 'antd'
import { buildQrPayload, type QrContentType, type QrErrorLevel } from '../utils/urlQr'
import { QrPreviewCard } from './QrPreviewCard'

const { Text } = Typography

export const UrlQrPanel: React.FC = () => {
  const [type, setType] = useState<QrContentType>('url')
  const [text, setText] = useState('https://devforge.app')
  const [wifiSsid, setWifiSsid] = useState('')
  const [wifiPassword, setWifiPassword] = useState('')
  const [wifiEncryption, setWifiEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA')
  const [wifiHidden, setWifiHidden] = useState(false)
  const [emailTo, setEmailTo] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [emailBody, setEmailBody] = useState('')
  const [phone, setPhone] = useState('')
  const [size, setSize] = useState(220)
  const [level, setLevel] = useState<QrErrorLevel>('M')
  const [fgColor, setFgColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [includeMargin, setIncludeMargin] = useState(true)

  const payload = useMemo(
    () => buildQrPayload({ type, text, wifiSsid, wifiPassword, wifiEncryption, wifiHidden, emailTo, emailSubject, emailBody, phone }),
    [type, text, wifiSsid, wifiPassword, wifiEncryption, wifiHidden, emailTo, emailSubject, emailBody, phone],
  )

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={14}>
        <Card title={<Text strong>QR Content &amp; Style</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Segmented
              value={type}
              onChange={(v) => setType(v as QrContentType)}
              options={[
                { label: 'URL / Text', value: 'url' },
                { label: 'WiFi', value: 'wifi' },
                { label: 'Email', value: 'email' },
                { label: 'Phone', value: 'phone' },
              ]}
            />

            {type === 'url' && (
              <div>
                <Text strong>URL or Text:</Text>
                <Input.TextArea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="https://example.com or any text..." className="mt-1 monospace-editor" />
              </div>
            )}

            {type === 'wifi' && (
              <Row gutter={[12, 12]}>
                <Col xs={24} sm={12}>
                  <Text strong>Network SSID *:</Text>
                  <Input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="MyWiFi" className="mt-1" />
                </Col>
                <Col xs={24} sm={12}>
                  <Text strong>Security:</Text>
                  <Select value={wifiEncryption} onChange={setWifiEncryption} style={{ width: '100%', marginTop: 4 }} options={[{ value: 'WPA', label: 'WPA / WPA2' }, { value: 'WEP', label: 'WEP' }, { value: 'nopass', label: 'No Password' }]} />
                </Col>
                {wifiEncryption !== 'nopass' && (
                  <Col xs={24} sm={12}>
                    <Text strong>Password:</Text>
                    <Input.Password value={wifiPassword} onChange={(e) => setWifiPassword(e.target.value)} placeholder="WiFi password" className="mt-1" />
                  </Col>
                )}
                <Col xs={24} sm={12} className="flex items-end pb-1">
                  <Space><Switch checked={wifiHidden} onChange={setWifiHidden} size="small" /><Text>Hidden SSID</Text></Space>
                </Col>
              </Row>
            )}

            {type === 'email' && (
              <Space direction="vertical" style={{ width: '100%' }} size="small">
                <Input value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="Recipient email (e.g. hello@devforge.app)" />
                <Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="Subject (optional)" />
                <Input.TextArea rows={2} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} placeholder="Message body (optional)" />
              </Space>
            )}

            {type === 'phone' && (
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+84901234567" />
            )}

            <Row gutter={[12, 12]} align="middle">
              <Col xs={12} sm={6}>
                <Text type="secondary" className="text-xs block">Size (px)</Text>
                <InputNumber min={128} max={512} step={16} value={size} onChange={(v) => setSize(Number(v) || 220)} style={{ width: '100%' }} />
              </Col>
              <Col xs={12} sm={6}>
                <Text type="secondary" className="text-xs block">Error Level</Text>
                <Select value={level} onChange={setLevel} style={{ width: '100%' }} options={[{ value: 'L', label: 'L (7%)' }, { value: 'M', label: 'M (15%)' }, { value: 'Q', label: 'Q (25%)' }, { value: 'H', label: 'H (30%)' }]} />
              </Col>
              <Col xs={8} sm={4}>
                <Text type="secondary" className="text-xs block">Foreground</Text>
                <Input type="color" aria-label="QR Foreground Color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} style={{ padding: 2 }} />
              </Col>
              <Col xs={8} sm={4}>
                <Text type="secondary" className="text-xs block">Background</Text>
                <Input type="color" aria-label="QR Background Color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} style={{ padding: 2 }} />
              </Col>
              <Col xs={8} sm={4}>
                <Text type="secondary" className="text-xs block">Margin</Text>
                <Switch checked={includeMargin} onChange={setIncludeMargin} size="small" />
              </Col>
            </Row>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Card title={<Text strong>QR Code Preview &amp; Export</Text>}>
          <QrPreviewCard
            value={payload}
            size={size}
            level={level}
            fgColor={fgColor}
            bgColor={bgColor}
            includeMargin={includeMargin}
            filenameBase={`devforge-${type}-qr`}
            showPayloadCopy
          />
        </Card>
      </Col>
    </Row>
  )
}
