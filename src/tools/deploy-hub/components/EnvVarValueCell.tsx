import React from 'react'
import { Button, Tag, Typography } from 'antd'
import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { DeployEnvVar } from '../types/deploy'

const { Text } = Typography

export interface EnvVarValueCellProps {
  row: DeployEnvVar
  revealed: boolean
  onToggleReveal: () => void
}

export const EnvVarValueCell: React.FC<EnvVarValueCellProps> = ({
  row,
  revealed,
  onToggleReveal,
}) => {
  const { t } = useTranslation()

  if (row.masked || row.value === null) {
    return <Tag color="orange">{t('deployHub.maskedByProvider')}</Tag>
  }

  return (
    <div className="flex items-center gap-1.5 min-w-0 max-w-full">
      <Text
        code
        className="inline-block max-w-[200px] sm:max-w-[340px] truncate align-middle"
        title={revealed ? row.value : undefined}
      >
        {revealed ? row.value : '••••••••••••'}
      </Text>
      <Button
        size="small"
        type="text"
        icon={revealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
        onClick={onToggleReveal}
      />
      <CopyButton text={row.value} size="small" />
    </div>
  )
}
