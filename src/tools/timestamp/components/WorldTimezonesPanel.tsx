import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Input, Space, Table, Tag, Typography } from 'antd'
import { GlobalOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { formatWorldTimezones, parseFlexibleDateInput, type WorldTimezoneRow } from '../utils/timestamp'

const { Text } = Typography

export interface WorldTimezonesPanelProps {
  defaultInput: string
}

export const WorldTimezonesPanel: React.FC<WorldTimezonesPanelProps> = ({ defaultInput }) => {
  const { t } = useTranslation()
  const [sourceInput, setSourceInput] = useState<string>(defaultInput)
  const parsed = useMemo(() => parseFlexibleDateInput(sourceInput), [sourceInput])

  const rows = useMemo<WorldTimezoneRow[]>(() => {
    if (!parsed) return []
    return formatWorldTimezones(parsed.toDate())
  }, [parsed])

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Card className="config-card">
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Text strong>{t('timestamp.epochOrIsoLabel')}</Text>
            <Input
              value={sourceInput}
              onChange={(e) => setSourceInput(e.target.value)}
              placeholder={t('timestamp.epochOrIsoPlaceholder')}
              className="monospace-editor w-full sm:w-[280px]"
            />
          </div>
          <Button
            icon={<ThunderboltOutlined />}
            onClick={() => setSourceInput(String(Math.floor(Date.now() / 1000)))}
          >
            {t('timestamp.useCurrentTime')}
          </Button>
        </Space>
      </Card>

      {!parsed ? (
        <Alert type="warning" showIcon message={t('timestamp.invalidDateEpoch')} description={t('timestamp.invalidDateEpochDesc')} />
      ) : (
        <Card
          title={
            <Space>
              <GlobalOutlined />
              <span>{t('timestamp.worldMatrixTitle')}</span>
            </Space>
          }
        >
          <Table<WorldTimezoneRow>
            rowKey="zone"
            dataSource={rows}
            pagination={false}
            size="small"
            scroll={{ x: true }}
            columns={[
              {
                title: t('timestamp.regionCityCol'),
                dataIndex: 'label',
                key: 'label',
                render: (val: string) => <Text strong>{val}</Text>,
              },
              {
                title: t('timestamp.timezoneIdCol'),
                dataIndex: 'zone',
                key: 'zone',
                render: (val: string) => <Tag color="blue">{val}</Tag>,
              },
              {
                title: t('timestamp.offsetCol'),
                dataIndex: 'offset',
                key: 'offset',
                render: (val: string) => <Tag>{val || 'UTC'}</Tag>,
              },
              {
                title: t('timestamp.formattedTimeCol'),
                dataIndex: 'formatted',
                key: 'formatted',
                render: (val: string) => (
                  <Space>
                    <Text code>{val}</Text>
                    <CopyButton text={val} size="small" type="text" />
                  </Space>
                ),
              },
            ]}
          />
        </Card>
      )}
    </Space>
  )
}
