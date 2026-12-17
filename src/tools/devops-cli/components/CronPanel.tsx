import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Tag, Typography } from 'antd'
import { ClockCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { CRON_PRESETS } from '../configs/devopsPresets'
import { parseCronExpression } from '../utils/cronUtils'

const { Text } = Typography

export const CronPanel: React.FC = () => {
  const { t } = useTranslation()
  const [expr, setExpr] = useState('*/5 * * * *')
  const parts = expr.trim().split(/\s+/)
  const parsed = parseCronExpression(expr, 6)

  const updateField = (idx: number, val: string) => {
    const next = [parts[0] ?? '*', parts[1] ?? '*', parts[2] ?? '*', parts[3] ?? '*', parts[4] ?? '*']
    next[idx] = val.trim() || '*'
    setExpr(next.join(' '))
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.cronTitle')}</Text>} extra={<CopyButton text={expr} size="small" />}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('devopsCli.presets')}</Text>
              <Space wrap size={4} className="mt-1">
                {CRON_PRESETS.map((p) => (
                  <Button key={p.label} size="small" type={expr === p.expr ? 'primary' : 'default'} onClick={() => setExpr(p.expr)}>
                    {p.label}
                  </Button>
                ))}
              </Space>
            </div>
            <div>
              <Text strong>{t('devopsCli.cronExprLabel')}</Text>
              <Input value={expr} onChange={(e) => setExpr(e.target.value)} className="mt-1 monospace-editor" />
            </div>
            <Row gutter={8}>
              {(['minute', 'hour', 'day', 'month', 'weekday'] as const).map((fieldKey, idx) => (
                <Col span={idx === 4 ? 4 : 5} key={fieldKey}>
                  <Text type="secondary" className="text-xs block">{t(`devopsCli.cronFields.${fieldKey}`)}</Text>
                  <Input size="small" value={parts[idx] ?? '*'} onChange={(e) => updateField(idx, e.target.value)} className="monospace-editor" />
                </Col>
              ))}
            </Row>
            {parsed.valid ? (
              <Alert type="success" showIcon message={parsed.description} />
            ) : (
              <Alert type="error" showIcon message={parsed.error} />
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Space><ClockCircleOutlined /><Text strong>{t('devopsCli.nextRunsTitle')}</Text></Space>}>
          {parsed.nextRuns.length === 0 ? (
            <Text type="secondary">{t('devopsCli.noRunsMatched')}</Text>
          ) : (
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              {parsed.nextRuns.map((run, idx) => (
                <div key={run} className="flex items-center justify-between p-2 rounded border border-black/10 dark:border-white/10">
                  <Text className="monospace-editor">{run}</Text>
                  <Tag color="blue">#{idx + 1}</Tag>
                </div>
              ))}
            </Space>
          )}
        </Card>
      </Col>
    </Row>
  )
}
