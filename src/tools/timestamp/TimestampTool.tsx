import React from 'react'
import { useLocation } from 'react-router-dom'
import { Card, Space, Tag, Typography } from 'antd'
import { ClockCircleOutlined, GlobalOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { DateCalculatorPanel } from './components/DateCalculatorPanel'
import { TimestampConverterPanel } from './components/TimestampConverterPanel'
import { WorldTimezonesPanel } from './components/WorldTimezonesPanel'
import { useTimestampConverter } from './hooks/useTimestampConverter'
import { TIMESTAMP_SECTION_LABELS } from './configs/sectionLabels'

const { Text } = Typography

export const TimestampTool: React.FC = () => {
  const ts = useTimestampConverter()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const subKey = pathname === '/timestamp/zones' ? 'zones' : pathname === '/timestamp/diff' ? 'diff' : 'epoch'
  const sectionLabel = t(`submenus.timestamp.${subKey}`, { defaultValue: TIMESTAMP_SECTION_LABELS[pathname] ?? 'Epoch Converter' })

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.timestamp.title')}
        description={t('toolMeta.timestamp.desc')}
        extra={
          <Space wrap>
            <Tag color="blue" style={{ marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            <Card size="small" style={{ background: 'var(--card-bg-subtle)' }}>
              <Space wrap>
                <ClockCircleOutlined style={{ color: '#1677ff' }} />
                <Text>Current Epoch:</Text>
                <Text strong code style={{ fontSize: 15 }}>{ts.currentEpoch}</Text>
                <CopyButton text={String(ts.currentEpoch)} size="small" />
              </Space>
            </Card>
          </Space>
        }
      />

      <div style={{ margin: '12px 0 16px' }}>
        <Tag color="geekblue" icon={<GlobalOutlined />}>
          Local Timezone: {ts.tzInfo.timezone} ({ts.tzInfo.offsetString})
        </Tag>
      </div>

      {pathname === '/timestamp/timezones' ? (
        <WorldTimezonesPanel defaultInput={ts.inputTimestamp} />
      ) : pathname === '/timestamp/calculator' ? (
        <DateCalculatorPanel defaultBase={ts.inputTimestamp} />
      ) : (
        <TimestampConverterPanel
          inputTimestamp={ts.inputTimestamp}
          unit={ts.unit}
          convResult={ts.convResult}
          selectedDate={ts.selectedDate}
          dateResult={ts.dateResult}
          onTimestampChange={ts.setInputTimestamp}
          onUnitChange={ts.setUnit}
          onUseCurrentTime={ts.handleUseCurrentTime}
          onDateChange={ts.setSelectedDate}
        />
      )}
    </div>
  )
}
