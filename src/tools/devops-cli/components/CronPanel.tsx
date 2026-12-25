import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Segmented, Space, Tag, Typography } from 'antd'
import { ClockCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { CRON_PRESETS } from '../configs/devopsPresets'
import { parseCronExpression } from '../utils/cronUtils'
import { EditableOutput } from '@/core/components/common/EditableOutput'

const { Text } = Typography

export const CronPanel: React.FC = () => {
  const { t } = useTranslation()
  const [expr, setExpr] = useState('*/5 * * * *')
  const [command, setCommand] = useState('/usr/bin/php /var/www/artisan schedule:run')
  const [logRedirect, setLogRedirect] = useState('>> /var/log/cron.log 2>&1')
  const [runCount, setRunCount] = useState<number>(6)

  const parts = expr.trim().split(/\s+/)
  const parsed = parseCronExpression(expr, runCount)

  const crontabLine = useMemo(() => {
    const base = `${expr.trim() || '* * * * *'} ${command.trim() || '/path/to/script.sh'}`
    return logRedirect.trim() ? `${base} ${logRedirect.trim()}` : base
  }, [expr, command, logRedirect])

  const updateField = (idx: number, val: string) => {
    const next = [parts[0] ?? '*', parts[1] ?? '*', parts[2] ?? '*', parts[3] ?? '*', parts[4] ?? '*']
    next[idx] = val.trim() || '*'
    setExpr(next.join(' '))
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('devopsCli.cronTitle')}</Text>} extra={<CopyButton text={expr} size="small" />}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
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
              <Alert type="success" showIcon title={parsed.description} />
            ) : (
              <Alert type="error" showIcon title={parsed.error} />
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Space orientation="vertical" style={{ width: '100%' }} size="middle">
          <Card size="small" title={<Text strong>{t('devopsCli.crontabLineLabel', { defaultValue: 'Crontab Entry' })}</Text>}>
            <Space orientation="vertical" style={{ width: '100%' }} size="small">
              <Input
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                addonBefore={t('devopsCli.cronCommandLabel', { defaultValue: 'Command' })}
                placeholder="/usr/bin/php /var/www/artisan schedule:run"
                className="monospace-editor"
              />
              <Input
                value={logRedirect}
                onChange={(e) => setLogRedirect(e.target.value)}
                addonBefore={t('devopsCli.cronLogLabel', { defaultValue: 'Log' })}
                placeholder=">> /var/log/cron.log 2>&1"
                className="monospace-editor"
              />
              <EditableOutput value={crontabLine} rows={2} filename="crontab.txt" />
            </Space>
          </Card>

          <Card
            size="small"
            title={<Space><ClockCircleOutlined /><Text strong>{t('devopsCli.nextRunsTitle')}</Text></Space>}
            extra={
              <Segmented
                size="small"
                value={runCount}
                onChange={(v) => setRunCount(Number(v))}
                options={[
                  { label: '5', value: 5 },
                  { label: '6', value: 6 },
                  { label: '10', value: 10 },
                  { label: '15', value: 15 },
                ]}
              />
            }
          >
            {parsed.nextRuns.length === 0 ? (
              <Text type="secondary">{t('devopsCli.noRunsMatched')}</Text>
            ) : (
              <Space orientation="vertical" style={{ width: '100%' }} size="small">
                {parsed.nextRuns.map((run, idx) => (
                  <div key={run} className="flex items-center justify-between p-2 rounded border border-black/10 dark:border-white/10">
                    <Text className="monospace-editor">{run}</Text>
                    <Tag color="blue">#{idx + 1}</Tag>
                  </div>
                ))}
              </Space>
            )}
          </Card>
        </Space>
      </Col>
    </Row>
  )
}
