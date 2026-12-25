import React from 'react'
import { Descriptions, Drawer, Space, Spin, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { GitHubCommitDetail } from '../types'

const { Text } = Typography

export interface CommitDetailDrawerProps {
  open: boolean
  loading: boolean
  detail: GitHubCommitDetail | null
  onClose: () => void
}

export const CommitDetailDrawer: React.FC<CommitDetailDrawerProps> = ({
  open,
  loading,
  detail,
  onClose,
}) => {
  const { t } = useTranslation()

  return (
    <Drawer
      title={t('integrations.commitDetailTitle')}
      open={open}
      onClose={onClose}
      width={680}
    >
      {loading ? (
        <div className="py-12 text-center"><Spin size="large" /></div>
      ) : detail ? (
        <Space orientation="vertical" style={{ width: '100%' }} size="middle">
          <Descriptions bordered size="small" column={1}>
            <Descriptions.Item label="SHA"><Text code>{detail.sha}</Text></Descriptions.Item>
            <Descriptions.Item label={t('integrations.authorLabel')}>{detail.author_name}</Descriptions.Item>
            <Descriptions.Item label={t('integrations.messageLabel')}>{detail.message}</Descriptions.Item>
            <Descriptions.Item label={t('integrations.statsLabel')}>
              <Space>
                <Tag color="green">+{detail.stats.additions}</Tag>
                <Tag color="red">-{detail.stats.deletions}</Tag>
              </Space>
            </Descriptions.Item>
          </Descriptions>

          <div className="flex flex-col gap-3">
            {detail.files.map((file) => (
              <div key={file.filename} className="rounded border border-black/10 dark:border-white/10 p-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                  <Text strong className="monospace-editor text-xs">{file.filename}</Text>
                  <Space size={4}>
                    <Tag>{file.status}</Tag>
                    <Tag color="green">+{file.additions}</Tag>
                    <Tag color="red">-{file.deletions}</Tag>
                  </Space>
                </div>
                {file.patch && (
                  <pre className="monospace-editor text-[11px] overflow-x-auto m-0 p-2 rounded bg-black/5 dark:bg-white/5 max-h-[260px]">
                    {file.patch}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </Space>
      ) : null}
    </Drawer>
  )
}
