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
    <div className="flex flex-col md:flex-row justify-between items-stretch md:items-start gap-3 mb-4">
      <div className="flex-1 min-w-[220px]">
        <Title level={1} className="!m-0 !text-xl !font-semibold">
          {title}
        </Title>
        <Text type="secondary">{description}</Text>
      </div>
      {extra && (
        <Space wrap className="shrink-0">
          {extra}
        </Space>
      )}
    </div>
  )
}
