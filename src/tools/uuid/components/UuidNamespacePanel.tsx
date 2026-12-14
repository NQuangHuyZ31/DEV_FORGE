import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Input, Segmented, Space, Switch, Typography } from 'antd'
import { CopyButton } from '@/core/components/common/CopyButton'
import { generateNamespaceUuid } from '../utils/uuid'
import { UUID_NAMESPACES } from '../configs/uuidConstants'

const { Text } = Typography

export const UuidNamespacePanel: React.FC = () => {
  const [version, setVersion] = useState<'v3' | 'v5'>('v5')
  const [namespaceUuid, setNamespaceUuid] = useState<string>(UUID_NAMESPACES.DNS)
  const [name, setName] = useState<string>('api.devforge.io')
  const [uppercase, setUppercase] = useState(false)
  const [hyphens, setHyphens] = useState(true)

  const output = useMemo(
    () => generateNamespaceUuid(version, namespaceUuid, name, { uppercase, hyphens }),
    [hyphens, name, namespaceUuid, uppercase, version],
  )

  return (
    <Space direction="vertical" style={{ width: '100%', marginTop: 16 }} size="middle">
      <Card className="config-card">
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Space wrap>
            <Text strong>Algorithm:</Text>
            <Segmented
              value={version}
              onChange={(v) => setVersion(v as 'v3' | 'v5')}
              options={[
                { label: 'UUID v5 (SHA-1)', value: 'v5' },
                { label: 'UUID v3 (MD5)', value: 'v3' },
              ]}
            />
            <Space size="small">
              <Switch size="small" checked={uppercase} onChange={setUppercase} aria-label="Uppercase" />
              <Text>Uppercase</Text>
            </Space>
            <Space size="small">
              <Switch size="small" checked={hyphens} onChange={setHyphens} aria-label="Hyphens" />
              <Text>Hyphens</Text>
            </Space>
          </Space>

          <div>
            <Text strong>Namespace UUID:</Text>
            <Space wrap style={{ margin: '6px 0' }} size="small">
              {(Object.keys(UUID_NAMESPACES) as Array<keyof typeof UUID_NAMESPACES>).map((key) => (
                <Button
                  key={key}
                  size="small"
                  type={namespaceUuid === UUID_NAMESPACES[key] ? 'primary' : 'default'}
                  onClick={() => setNamespaceUuid(UUID_NAMESPACES[key])}
                >
                  {key}
                </Button>
              ))}
            </Space>
            <Input
              value={namespaceUuid}
              onChange={(e) => setNamespaceUuid(e.target.value)}
              placeholder="Enter Namespace UUID..."
            />
          </div>

          <div>
            <Text strong>Name:</Text>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter name (e.g. api.devforge.io)..."
              style={{ marginTop: 6 }}
            />
          </div>
        </Space>
      </Card>

      {!output.success ? (
        <Alert type="error" showIcon message="Cannot Generate Namespace UUID" description={output.error} />
      ) : (
        <Card title={<Text strong>Deterministic {version.toUpperCase()} Result</Text>} extra={<CopyButton text={output.result} size="small" />}>
          <Text code style={{ fontSize: 16 }}>{output.result}</Text>
        </Card>
      )}
    </Space>
  )
}
