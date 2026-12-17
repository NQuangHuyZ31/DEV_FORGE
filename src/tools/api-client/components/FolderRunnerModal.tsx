import React from 'react'
import { Modal, Space, Spin, Tag, Typography } from 'antd'
import { PlayCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { HTTP_METHOD_COLORS } from '../configs/httpMethods'
import type { FolderRunItemResult } from '../types/apiClient'

const { Text } = Typography

export interface FolderRunnerModalProps {
  open: boolean
  folderName: string
  running: boolean
  results: FolderRunItemResult[]
  onClose: () => void
}

export const FolderRunnerModal: React.FC<FolderRunnerModalProps> = ({
  open,
  folderName,
  running,
  results,
  onClose,
}) => {
  const { t } = useTranslation()
  const passedCount = results.filter((r) => r.passed).length

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={640}
      title={
        <Space>
          <PlayCircleOutlined />
          <span>{t('apiClient.collectionRunnerTitle', { name: folderName })}</span>
          {!running && results.length > 0 && (
            <Tag color={passedCount === results.length ? 'success' : 'warning'}>
              {t('apiClient.passedCount', { passed: passedCount, total: results.length })}
            </Tag>
          )}
        </Space>
      }
    >
      {running && results.length === 0 ? (
        <div className="py-8 text-center">
          <Spin size="large" />
          <div className="mt-2">
            <Text type="secondary">{t('apiClient.runningSequentially')}</Text>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto">
          {results.map((item) => (
            <div key={item.requestId} className="flex items-center justify-between gap-2 p-2.5 rounded border border-black/10 dark:border-white/10">
              <div className="min-w-0">
                <Space size="small">
                  <Tag color={item.passed ? 'success' : 'error'}>{item.passed ? 'PASS' : 'FAIL'}</Tag>
                  <Tag color={HTTP_METHOD_COLORS[item.method]}>{item.method}</Tag>
                  <Text strong>{item.name}</Text>
                </Space>
                <div className="text-xs opacity-70 truncate mt-1 monospace-editor">{item.url}</div>
                {item.error && <Text type="danger" className="text-xs">{item.error}</Text>}
              </div>
              <Space size="small" className="shrink-0">
                {item.status !== undefined && <Tag>{item.status}</Tag>}
                <Text type="secondary" className="text-xs">{item.durationMs} ms</Text>
              </Space>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
