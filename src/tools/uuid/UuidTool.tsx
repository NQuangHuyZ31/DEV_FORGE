import React from 'react'
import { Card, Button, Space, Typography, Slider, InputNumber, Switch, List, Row, Col, Tag } from 'antd'
import { ReloadOutlined, KeyOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useUuidGenerator } from './hooks/useUuidGenerator'

const { Text } = Typography

export const UuidTool: React.FC = () => {
  const ug = useUuidGenerator()

  return (
    <div className="tool-container">
      <ToolHeader
        title="UUID v4 Generator"
        description="Generate cryptographically secure random Version 4 UUIDs using browser Web Crypto APIs."
        extra={
          <>
            <CopyButton
              text={ug.allUuidsText}
              label="Copy All UUIDs"
              type="primary"
              size="middle"
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => ug.handleGenerate()}
            >
              Regenerate
            </Button>
          </>
        }
      />

      <Card style={{ margin: '16px 0' }} className="config-card">
        <Row gutter={[24, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Text strong>Quantity (1 - 100):</Text>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <Slider min={1} max={100} value={ug.count} onChange={ug.handleCountChange} style={{ flex: 1 }} />
              <InputNumber min={1} max={100} value={ug.count} onChange={ug.handleCountChange} />
            </div>
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Space direction="vertical" size="small">
              <Text strong>Uppercase:</Text>
              <Switch checked={ug.uppercase} onChange={ug.handleUppercaseChange} />
            </Space>
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Space direction="vertical" size="small">
              <Text strong>Include Hyphens:</Text>
              <Switch checked={ug.hyphens} onChange={ug.handleHyphensChange} />
            </Space>
          </Col>

          <Col xs={24} md={8}>
            <Tag color="cyan" icon={<CheckCircleOutlined />}>
              RFC 4122 Compliant (crypto.randomUUID)
            </Tag>
          </Col>
        </Row>
      </Card>

      <Card
        title={
          <Space>
            <KeyOutlined />
            <span>Generated UUIDs</span>
            <Tag color="blue">{ug.uuids.length} generated</Tag>
          </Space>
        }
        extra={<CopyButton text={ug.allUuidsText} label="Copy All" size="small" />}
      >
        <List
          bordered
          dataSource={ug.uuids}
          renderItem={(uuid, index) => (
            <List.Item actions={[<CopyButton key="copy" text={uuid} size="small" type="text" />]} style={{ padding: '10px 16px' }}>
              <Space>
                <Tag color="default" style={{ width: 36, textAlign: 'center' }}>
                  #{index + 1}
                </Tag>
                <Text code style={{ fontSize: 14 }}>
                  {uuid}
                </Text>
              </Space>
            </List.Item>
          )}
        />
      </Card>
    </div>
  )
}
