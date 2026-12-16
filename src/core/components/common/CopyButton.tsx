import React, { useState } from 'react'
import { Button, Tooltip, message } from 'antd'
import { CopyOutlined, CheckOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { copyToClipboard } from '@/core/utils/clipboard'

interface CopyButtonProps {
  text: string
  label?: string
  tooltip?: string
  size?: 'small' | 'middle' | 'large'
  type?: 'default' | 'primary' | 'text' | 'link'
  className?: string
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label,
  tooltip,
  size = 'middle',
  type = 'default',
  className,
}) => {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const resolvedTooltip = tooltip ?? t('copyBtn.tooltip')

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!text) {
      message.warning(t('copyBtn.empty'))
      return
    }

    const res = await copyToClipboard(text)
    if (res.success) {
      setCopied(true)
      message.success(t('copyBtn.success'))
      setTimeout(() => setCopied(false), 2000)
    } else {
      message.error(res.error || t('copyBtn.failed'))
    }
  }

  return (
    <Tooltip title={copied ? t('copyBtn.copiedTooltip') : resolvedTooltip}>
      <Button
        size={size}
        type={type}
        icon={copied ? <CheckOutlined style={{ color: '#52c41a' }} /> : <CopyOutlined />}
        onClick={handleCopy}
        className={className}
      >
        {label}
      </Button>
    </Tooltip>
  )
}
