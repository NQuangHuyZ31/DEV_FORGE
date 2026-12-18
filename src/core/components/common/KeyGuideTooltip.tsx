import React from 'react'
import { Tooltip } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'

interface KeyGuideTooltipProps {
  title: React.ReactNode
  url?: string
  ariaLabel?: string
}

export const KeyGuideTooltip: React.FC<KeyGuideTooltipProps> = ({
  title,
  url,
  ariaLabel = 'How to get key',
}) => {
  const icon = (
    <QuestionCircleOutlined
      aria-label={ariaLabel}
      className="text-slate-400 hover:text-blue-400 transition-colors cursor-pointer text-sm"
    />
  )

  return (
    <Tooltip title={title} placement="top" styles={{ root: { maxWidth: 320 } }}>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          className="inline-flex items-center"
        >
          {icon}
        </a>
      ) : (
        <span className="inline-flex items-center">{icon}</span>
      )}
    </Tooltip>
  )
}
