import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Descriptions, Input, Space, Tag, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { generateId, inspectId } from '../utils/uuid'

const { Text } = Typography

export const UuidInspectorPanel: React.FC = () => {
  const { t } = useTranslation()
  const [input, setInput] = useState<string>(() => generateId('v7'))

  const result = useMemo(() => inspectId(input), [input])

  return (
    <Space orientation="vertical" style={{ width: '100%', marginTop: 16 }} size="middle">
      <Card className="config-card">
        <Space orientation="vertical" style={{ width: '100%' }} size="small">
          <Input
            prefix={<SearchOutlined />}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('uuid.inspectPlaceholder')}
            allowClear
          />
          <Space wrap size="small">
            <Button size="small" onClick={() => setInput(generateId('v7'))}>{t('uuid.sampleV7')}</Button>
            <Button size="small" onClick={() => setInput(generateId('v1'))}>{t('uuid.sampleV1')}</Button>
            <Button size="small" onClick={() => setInput(generateId('v4'))}>{t('uuid.sampleV4')}</Button>
            <Button size="small" onClick={() => setInput(generateId('ulid'))}>{t('uuid.sampleUlid')}</Button>
          </Space>
        </Space>
      </Card>

      {!result.valid ? (
        <Alert type="error" showIcon title={t('uuid.invalidId')} description={result.error} />
      ) : (
        <Card title={<Text strong>{t('uuid.inspectionResult')}</Text>} extra={<CopyButton text={result.normalized ?? ''} size="small" />}>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={t('uuid.status')}>
              <Tag color="success">{t('uuid.validKind', { kind: result.kind })}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label={t('uuid.version')}>
              <Tag color="blue">{result.versionLabel}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label={t('uuid.variant')}>{result.variant}</Descriptions.Item>
            <Descriptions.Item label={t('uuid.normalized')}>
              <Text code>{result.normalized}</Text>
            </Descriptions.Item>
            {result.timestampIso && (
              <Descriptions.Item label={t('uuid.embeddedTimestamp')}>
                <Space wrap>
                  <Text code>{result.timestampIso}</Text>
                  <Text type="secondary">({result.timestampMs} ms)</Text>
                </Space>
              </Descriptions.Item>
            )}
            {result.bytesHex && (
              <Descriptions.Item label={t('uuid.rawBytes')}>
                <Text code style={{ wordBreak: 'break-all' }}>{result.bytesHex}</Text>
              </Descriptions.Item>
            )}
          </Descriptions>
        </Card>
      )}
    </Space>
  )
}
