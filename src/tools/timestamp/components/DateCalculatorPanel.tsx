import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Input, InputNumber, Row, Segmented, Select, Space, Tag, Typography } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { addSubtractDate, calculateDateDiff, type DateMathUnit } from '../utils/timestamp'

const { Text } = Typography

export interface DateCalculatorPanelProps {
  defaultBase: string
}

const MATH_UNITS: Array<{ label: string; value: DateMathUnit }> = [
  { label: 'Minutes', value: 'minutes' },
  { label: 'Hours', value: 'hours' },
  { label: 'Days', value: 'days' },
  { label: 'Weeks', value: 'weeks' },
  { label: 'Months', value: 'months' },
  { label: 'Years', value: 'years' },
]

export const DateCalculatorPanel: React.FC<DateCalculatorPanelProps> = ({ defaultBase }) => {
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
          title="Date Difference (Duration)"
          extra={
            <Button
              size="small"
              icon={<SwapOutlined />}
              onClick={() => {
                setStartInput(endInput)
                setEndInput(startInput)
              }}
            >
              Swap
            </Button>
          }
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>Start (Epoch or ISO):</Text>
              <Input value={startInput} onChange={(e) => setStartInput(e.target.value)} style={{ marginTop: 6 }} />
            </div>
            <div>
              <Text strong>End (Epoch or ISO):</Text>
              <Input value={endInput} onChange={(e) => setEndInput(e.target.value)} style={{ marginTop: 6 }} />
            </div>

            {!diffResult.isValid ? (
              <Alert type="warning" showIcon message={diffResult.error} />
            ) : (
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="Direction">
                  <Tag color={diffResult.direction === 'after' ? 'green' : diffResult.direction === 'before' ? 'orange' : 'blue'}>
                    {diffResult.direction === 'after'
                      ? 'End is after Start'
                      : diffResult.direction === 'before'
                        ? 'End is before Start'
                        : 'Same timestamp'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Breakdown">
                  <Text code>
                    {diffResult.breakdown?.years}y {diffResult.breakdown?.months}m {diffResult.breakdown?.days}d{' '}
                    {diffResult.breakdown?.hours}h {diffResult.breakdown?.minutes}m {diffResult.breakdown?.seconds}s
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Total Days">{diffResult.totals?.days}</Descriptions.Item>
                <Descriptions.Item label="Total Hours">{diffResult.totals?.hours}</Descriptions.Item>
                <Descriptions.Item label="Total Seconds">{diffResult.totals?.seconds}</Descriptions.Item>
              </Descriptions>
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title="Add / Subtract Duration">
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Text strong>Base (Epoch or ISO):</Text>
              <Input value={mathBase} onChange={(e) => setMathBase(e.target.value)} style={{ marginTop: 6 }} />
            </div>

            <Space wrap>
              <Segmented
                value={operation}
                onChange={(v) => setOperation(v as 'add' | 'subtract')}
                options={[
                  { label: '+ Add', value: 'add' },
                  { label: '- Subtract', value: 'subtract' },
                ]}
              />
              <InputNumber min={0} max={100000} value={amount} onChange={(v) => setAmount(v ?? 0)} />
              <Select value={mathUnit} onChange={setMathUnit} options={MATH_UNITS} style={{ width: 120 }} />
            </Space>

            {!mathResult.isValid ? (
              <Alert type="warning" showIcon message={mathResult.error} />
            ) : (
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="UTC (ISO 8601)">
                  <Space>
                    <Text code>{mathResult.utcIso}</Text>
                    <CopyButton text={mathResult.utcIso ?? ''} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="Local Time">{mathResult.localString}</Descriptions.Item>
                <Descriptions.Item label="Epoch (Seconds)">
                  <Space>
                    <Text code>{mathResult.seconds}</Text>
                    <CopyButton text={String(mathResult.seconds ?? '')} size="small" type="text" />
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="Relative">{mathResult.relative}</Descriptions.Item>
              </Descriptions>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
