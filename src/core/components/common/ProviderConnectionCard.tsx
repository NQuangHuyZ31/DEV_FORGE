import React from 'react'
import { Alert, Button, Card, Space, Typography } from 'antd'
import { DisconnectOutlined, LinkOutlined } from '@ant-design/icons'
import { KeyGuideTooltip } from '@/core/components/common/KeyGuideTooltip'

const { Text } = Typography

export interface ProviderConnectionCardProps {
  title: string
  icon: React.ReactNode
  connected: boolean
  connectedLabel: string
  disconnectLabel: string
  connectLabel: string
  connecting?: boolean
  disconnecting?: boolean
  hint?: React.ReactNode
  keyGuide?: { title: React.ReactNode; url?: string; ariaLabel?: string }
  extra?: React.ReactNode
  onConnect: () => void
  onDisconnect: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

export const ProviderConnectionCard: React.FC<ProviderConnectionCardProps> = ({
  title,
  icon,
  connected,
  connectedLabel,
  disconnectLabel,
  connectLabel,
  connecting = false,
  disconnecting = false,
  hint,
  keyGuide,
  extra,
  onConnect,
  onDisconnect,
  children,
  footer,
  className = 'h-full',
}) => (
  <Card
    size="small"
    className={className}
    title={
      <Space>
        {icon}
        <Text strong>{title}</Text>
        {keyGuide && (
          <KeyGuideTooltip
            title={keyGuide.title}
            url={keyGuide.url}
            ariaLabel={keyGuide.ariaLabel}
          />
        )}
      </Space>
    }
    extra={extra}
  >
    <Space orientation="vertical" size="middle" className="w-full">
      {connected && (
        <Alert
          type="success"
          showIcon
          title={connectedLabel}
          action={
            <Button
              size="small"
              danger
              icon={<DisconnectOutlined />}
              loading={disconnecting}
              onClick={onDisconnect}
            >
              {disconnectLabel}
            </Button>
          }
        />
      )}

      {hint && (
        <Text type="secondary" className="text-xs">
          {hint}
        </Text>
      )}

      {children}

      <Button
        type="primary"
        icon={<LinkOutlined />}
        loading={connecting}
        onClick={onConnect}
      >
        {connectLabel}
      </Button>

      {footer}
    </Space>
  </Card>
)
