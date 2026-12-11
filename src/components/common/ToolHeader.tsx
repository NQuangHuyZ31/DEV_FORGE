import React from 'react'
import { Space, Typography } from 'antd'

const { Title, Text } = Typography

interface ToolHeaderProps {
  title: string
  description: string
  extra?: React.ReactNode
}

export const ToolHeader: React.FC<ToolHeaderProps> = ({ title, description, extra }) => {
  return (
    <div className="tool-header">
      <div className="tool-header-info">
        <Title level={4} style={{ margin: 0 }}>
          {title}
        </Title>
        <Text type="secondary">{description}</Text>
      </div>
      {extra && (
        <Space wrap className="tool-header-actions">
          {extra}
        </Space>
      )}
    </div>
  )
}
