import React from 'react'
import { Space, Tag, Typography } from 'antd'

const { Title, Text } = Typography

interface ToolHeaderProps {
  title: string
  description: string
  sectionLabel?: React.ReactNode
  sectionIcon?: React.ReactNode
  extra?: React.ReactNode
}

export const ToolHeader: React.FC<ToolHeaderProps> = ({
  title,
  description,
  sectionLabel,
  sectionIcon,
  extra,
}) => {
  const hasRight = Boolean(sectionLabel || extra)
  return (
    <div className="flex flex-col md:flex-row justify-between items-stretch md:items-start gap-3 mb-4">
      <div className="flex-1 min-w-[220px]">
        <Title level={1} className="!m-0 !text-xl !font-semibold">
          {title}
        </Title>
        <Text type="secondary">{description}</Text>
      </div>
      {hasRight && (
        <Space wrap className="shrink-0">
          {sectionLabel && (
            <Tag color="blue" icon={sectionIcon} className="!me-0">
              {sectionLabel}
            </Tag>
          )}
          {extra}
        </Space>
      )}
    </div>
  )
}
