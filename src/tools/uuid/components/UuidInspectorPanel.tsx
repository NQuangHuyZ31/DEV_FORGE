import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Descriptions, Input, Space, Tag, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { generateId, inspectId } from '../utils/uuid'

const { Text } = Typography

export const UuidInspectorPanel: React.FC = () => {
  const [input, setInput] = useState<string>(() => generateId('v7'))

  const result = useMemo(() => inspectId(input), [input])

  return (
    <Space direction="vertical" style={{ width: '100%', marginTop: 16 }} size="middle">
      <Card className="config-card">
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Input
            prefix={<SearchOutlined />}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste any UUID (v1/v3/v4/v5/v7/NIL/MAX) or ULID..."
            allowClear
          />
          <Space wrap size="small">
            <Button size="small" onClick={() => setInput(generateId('v7'))}>Sample UUID v7</Button>
            <Button size="small" onClick={() => setInput(generateId('v1'))}>Sample UUID v1</Button>
            <Button size="small" onClick={() => setInput(generateId('v4'))}>Sample UUID v4</Button>
            <Button size="small" onClick={() => setInput(generateId('ulid'))}>Sample ULID</Button>
          </Space>
        </Space>
      </Card>

      {!result.valid ? (
        <Alert type="error" showIcon message="Invalid Identifier" description={result.error} />
      ) : (
        <Card title={<Text strong>Inspection Result</Text>} extra={<CopyButton text={result.normalized ?? ''} size="small" />}>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Status">
              <Tag color="success">Valid {result.kind}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Version">
              <Tag color="blue">{result.versionLabel}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Variant">{result.variant}</Descriptions.Item>
            <Descriptions.Item label="Normalized">
              <Text code>{result.normalized}</Text>
            </Descriptions.Item>
            {result.timestampIso && (
              <Descriptions.Item label="Embedded Timestamp (UTC)">
                <Space wrap>
                  <Text code>{result.timestampIso}</Text>
                  <Text type="secondary">({result.timestampMs} ms)</Text>
                </Space>
              </Descriptions.Item>
            )}
            {result.bytesHex && (
              <Descriptions.Item label="Raw Bytes (Hex)">
                <Text code style={{ wordBreak: 'break-all' }}>{result.bytesHex}</Text>
              </Descriptions.Item>
            )}
          </Descriptions>
        </Card>
      )}
    </Space>
  )
}
