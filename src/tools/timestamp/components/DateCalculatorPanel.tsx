import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Input, InputNumber, Row, Segmented, Select, Space, Tag, Typography } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { addSubtractDate, calculateDateDiff, type DateMathUnit } from '../utils/timestamp'
import { DATE_MATH_UNITS } from '../configs/dateUnits'

const { Text } = Typography

export interface DateCalculatorPanelProps {
  defaultBase: string
}

export const DateCalculatorPanel: React.FC<DateCalculatorPanelProps> = ({ defaultBase }) => {
  const { t } = useTranslation()
  const [startInput, setStartInput] = useState<string>(defaultBase)
  const [endInput, setEndInput] = useState<string>(() => new Date(Date.now() + 86_400_000 * 7).toISOString())

  const [mathBase, setMathBase] = useState<string>(defaultBase)
  const [operation, setOperation] = useState<'add' | 'subtract'>('add')
  const [amount, setAmount] = useState<number>(7)
  const [mathUnit, setMathUnit] = useState<DateMathUnit>('days')

  const diffResult = useMemo(() => calculateDateDiff(startInput, endInput), [startInput, endInput])
  const mathResult = useMemo(
    () => addSubtractDate(mathBase, operation, amount, mathUnit),
    [amount, mathBase, mathUnit, operation],
  )

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card
          title={t('timestamp.dateDiffTitle')}
          extra={
            <Button
              size="small"
              icon={<SwapOutlined />}
              onClick={() => {
                setStartInput(endInput)
                setEndInput(startInput)
              }}
            >
              {t('timestamp.swap')}
            </Button>
          }
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('timestamp.startLabel')}</Text>
              <Input value={startInput} onChange={(e) => setStartInput(e.target.value)} style={{ marginTop: 6 }} />
            </div>
            <div>
              <Text strong>{t('timestamp.endLabel')}</Text>
              <Input value={endInput} onChange={(e) => setEndInput(e.target.value)} style={{ marginTop: 6 }} />
            </div>

            {!diffResult.isValid ? (
              <Alert type="warning" showIcon message={diffResult.error} />
            ) : (
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label={t('timestamp.direction')}>
                  <Tag color={diffResult.direction === 'after' ? 'green' : diffResult.direction === 'before' ? 'orange' : 'blue'}>
                    {diffResult.direction === 'after'
                      ? t('timestamp.endAfterStart')
                      : diffResult.direction === 'before'
                        ? t('timestamp.endBeforeStart')
                        : t('timestamp.sameTimestamp')}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.breakdown')}>
                  <Text code>
                    {diffResult.breakdown?.years}y {diffResult.breakdown?.months}m {diffResult.breakdown?.days}d{' '}
                    {diffResult.breakdown?.hours}h {diffResult.breakdown?.minutes}m {diffResult.breakdown?.seconds}s
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.totalDays')}>{diffResult.totals?.days}</Descriptions.Item>
                <Descriptions.Item label={t('timestamp.totalHours')}>{diffResult.totals?.hours}</Descriptions.Item>
                <Descriptions.Item label={t('timestamp.totalSeconds')}>{diffResult.totals?.seconds}</Descriptions.Item>
              </Descriptions>
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={t('timestamp.addSubtractTitle')}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>{t('timestamp.baseLabel')}</Text>
              <Input value={mathBase} onChange={(e) => setMathBase(e.target.value)} style={{ marginTop: 6 }} />
            </div>

            <Space wrap>
              <Segmented
                value={operation}
                onChange={(v) => setOperation(v as 'add' | 'subtract')}
                options={[
                  { label: t('timestamp.opAdd'), value: 'add' },
                  { label: t('timestamp.opSubtract'), value: 'subtract' },
                ]}
              />
              <InputNumber min={0} max={100000} value={amount} onChange={(v) => setAmount(v ?? 0)} />
              <Select
                value={mathUnit}
                onChange={setMathUnit}
                options={DATE_MATH_UNITS.map((u) => ({ value: u.value, label: t(`timestamp.units.${u.value}`, { defaultValue: u.label }) }))}
                style={{ width: 120 }}
              />
            </Space>

            {!mathResult.isValid ? (
              <Alert type="warning" showIcon message={mathResult.error} />
            ) : (
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label={t('timestamp.utcIso')}>
                  <Space>
                    <Text code>{mathResult.utcIso}</Text>
                    <CopyButton text={mathResult.utcIso ?? ''} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.localTime')}>{mathResult.localString}</Descriptions.Item>
                <Descriptions.Item label={t('timestamp.epochSeconds')}>
                  <Space>
                    <Text code>{mathResult.seconds}</Text>
                    <CopyButton text={String(mathResult.seconds ?? '')} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label={t('timestamp.relative')}>{mathResult.relative}</Descriptions.Item>
              </Descriptions>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
