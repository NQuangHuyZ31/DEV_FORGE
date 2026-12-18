import React from 'react'
import { Drawer, Empty, Space, Spin, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { DeployLogLine } from '../types/deploy'

const { Text } = Typography

interface DeploymentLogsDrawerProps {
  open: boolean
  loading: boolean
  deploymentId: string | null
  logs: DeployLogLine[]
  onClose: () => void
}

export const DeploymentLogsDrawer: React.FC<DeploymentLogsDrawerProps> = ({
  open,
  loading,
  deploymentId,
  logs,
  onClose,
}) => {
  const { t } = useTranslation()
  const rawText = logs.map((l) => `${l.timestamp ? `[${l.timestamp}] ` : ''}${l.message}`).join('\n')

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="large"
      title={
        <Space>
          <Text strong>{t('deployHub.buildLogsTitle')}</Text>
          {deploymentId && <Tag className="monospace-editor">{deploymentId.slice(0, 14)}</Tag>}
        </Space>
      }
      extra={logs.length > 0 ? <CopyButton text={rawText} size="small" /> : null}
    >
      {loading ? (
        <div className="flex justify-center py-12"><Spin /></div>
      ) : logs.length === 0 ? (
        <Empty description={t('deployHub.noLogs')} />
      ) : (
        <div className="rounded-lg bg-slate-950 text-slate-100 p-3 font-mono text-xs overflow-auto max-h-[72vh] space-y-1">
          {logs.map((line, idx) => (
            <div
              key={`${line.timestamp}-${idx}`}
              className={
                line.level === 'error'
                  ? 'text-red-400'
                  : line.level === 'warn'
                    ? 'text-amber-300'
                    : 'text-slate-200'
              }
            >
              {line.timestamp && <span className="text-slate-500 mr-2">[{line.timestamp}]</span>}
              <span className="whitespace-pre-wrap break-all">{line.message}</span>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  )
}
