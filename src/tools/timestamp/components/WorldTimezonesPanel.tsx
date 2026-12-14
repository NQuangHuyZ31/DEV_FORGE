import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Input, Space, Table, Tag, Typography } from 'antd'
import { GlobalOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { formatWorldTimezones, parseFlexibleDateInput, type WorldTimezoneRow } from '../utils/timestamp'

const { Text } = Typography

export interface WorldTimezonesPanelProps {
  defaultInput: string
}

export const WorldTimezonesPanel: React.FC<WorldTimezonesPanelProps> = ({ defaultInput }) => {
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
          <Space wrap>
            <Text strong>Epoch or ISO Date:</Text>
            <Input
              value={sourceInput}
              onChange={(e) => setSourceInput(e.target.value)}
              placeholder="Enter epoch (s/ms) or ISO date..."
              style={{ width: 280 }}
              className="monospace-editor"
            />
          </Space>
          <Button
            icon={<ThunderboltOutlined />}
            onClick={() => setSourceInput(String(Math.floor(Date.now() / 1000)))}
          >
            Use Current Time
          </Button>
        </Space>
      </Card>

      {!parsed ? (
        <Alert type="warning" showIcon message="Invalid Date / Epoch" description="Enter a valid Unix timestamp or ISO 8601 date string." />
      ) : (
        <Card
          title={
            <Space>
              <GlobalOutlined />
              <span>World Timezone Matrix</span>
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
                title: 'Region / City',
                dataIndex: 'label',
                key: 'label',
                render: (val: string) => <Text strong>{val}</Text>,
              },
              {
                title: 'Timezone ID',
                dataIndex: 'zone',
                key: 'zone',
                render: (val: string) => <Tag color="blue">{val}</Tag>,
              },
              {
                title: 'Offset',
                dataIndex: 'offset',
                key: 'offset',
                render: (val: string) => <Tag>{val || 'UTC'}</Tag>,
              },
              {
                title: 'Formatted Time',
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
