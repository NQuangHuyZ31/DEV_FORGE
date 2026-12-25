import React, { useState } from 'react'
import { Breadcrumb, Button, Card, Checkbox, Empty, Input, Modal, Popconfirm, Select, Spin, Tag, Tooltip, Typography, theme } from 'antd'
import {
  ArrowUpOutlined,
  DeleteOutlined,
  EditOutlined,
  FileImageOutlined,
  FolderAddOutlined,
  FolderOutlined,
  HomeOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { CLOUD_PROVIDER_META } from '../config/providers'
import type { CloudBrowseResult, CloudConnection, CloudStorageProvider } from '../types'

const { Text } = Typography

export interface BreadcrumbCrumb {
  path: string
  label: string
}

interface CloudExplorerPaneProps {
  title: string
  provider: CloudStorageProvider | undefined
  connections: CloudConnection[]
  folder: string
  breadcrumbs: BreadcrumbCrumb[]
  data: CloudBrowseResult | null
  loading: boolean
  selectedKeys: string[]
  onProviderChange: (p: CloudStorageProvider) => void
  onNavigateFolder: (folder: string, label?: string) => void
  onRefresh: () => void
  onToggleSelect: (key: string) => void
  onDeleteFile: (objectKey: string) => void
  onCreateFolder: (name: string) => Promise<void>
  onDeleteFolder: (folderPath: string) => void
  onRenameFile: (objectKey: string, newName: string) => Promise<void>
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const CloudExplorerPane: React.FC<CloudExplorerPaneProps> = ({
  title, provider, connections, folder, breadcrumbs, data, loading, selectedKeys,
  onProviderChange, onNavigateFolder, onRefresh, onToggleSelect,
  onDeleteFile, onCreateFolder, onDeleteFolder, onRenameFile,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const [folderModalOpen, setFolderModalOpen] = useState(false)
  const [folderDraft, setFolderDraft] = useState('')
  const [renameTarget, setRenameTarget] = useState<{ key: string; name: string } | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const parentFolder = breadcrumbs.length > 1 ? breadcrumbs[breadcrumbs.length - 2].path : ''

  const submitNewFolder = async () => {
    const clean = folderDraft.trim().replace(/^\/+|\/+$/g, '')
    if (!clean) return
    setSubmitting(true)
    try {
      await onCreateFolder(clean)
      setFolderModalOpen(false)
      setFolderDraft('')
    } finally {
      setSubmitting(false)
    }
  }

  const submitRename = async () => {
    const clean = renameDraft.trim()
    if (!renameTarget || !clean) return
    setSubmitting(true)
    try {
      await onRenameFile(renameTarget.key, clean)
      setRenameTarget(null)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card
      size="small"
      title={
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Text strong>{title}</Text>
          <Select
            size="small"
            value={provider}
            placeholder={t('cloudExplorer.selectCloud')}
            style={{ minWidth: 185 }}
            onChange={(v) => onProviderChange(v)}
            options={connections.map((c) => {
              const p = c.provider as CloudStorageProvider
              return {
                value: p,
                label: `${CLOUD_PROVIDER_META[p]?.label ?? c.provider}${c.account_username ? ` (${c.account_username})` : ''}`,
              }
            })}
          />
        </div>
      }
    >
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <Breadcrumb
          items={[
            { title: <a onClick={() => onNavigateFolder('')}><HomeOutlined /> {t('cloudExplorer.root')}</a> },
            ...breadcrumbs.map((crumb) => ({
              title: <a onClick={() => onNavigateFolder(crumb.path, crumb.label)}>{crumb.label}</a>,
            })),
          ]}
        />
        <div className="flex items-center gap-1">
          <Tooltip title={t('cloudExplorer.newFolder')}>
            <Button size="small" icon={<FolderAddOutlined />} disabled={!provider || loading} onClick={() => { setFolderDraft(''); setFolderModalOpen(true) }} />
          </Tooltip>
          <Button size="small" icon={<ArrowUpOutlined />} disabled={!folder || loading} onClick={() => onNavigateFolder(parentFolder)} />
          <Button size="small" icon={<ReloadOutlined />} loading={loading} disabled={!provider} onClick={onRefresh} />
        </div>
      </div>

      <Spin spinning={loading}>
        {!provider ? (
          <Empty description={t('cloudExplorer.noCloudSelected')} />
        ) : !data || (data.folders.length === 0 && data.files.length === 0) ? (
          <Empty description={t('cloudExplorer.emptyFolder')} />
        ) : (
          <div className="flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
            {data.folders.map((f) => {
              const displayName =
                f.path === '__shared_with_me__'
                  ? t('cloudExplorer.gdriveSharedWithMe')
                  : f.path === '__computers__'
                    ? t('cloudExplorer.gdriveComputers')
                    : f.name
              const isVirtual = f.path === '__shared_with_me__' || f.path === '__computers__'
              return (
              <div
                key={f.path}
                role="button"
                tabIndex={0}
                onClick={() => onNavigateFolder(f.path, displayName)}
                onKeyDown={(e) => { if (e.key === 'Enter') onNavigateFolder(f.path, displayName) }}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer hover:opacity-90"
                style={{ backgroundColor: token.colorFillQuaternary, border: `1px solid ${token.colorBorderSecondary}` }}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <FolderOutlined style={{ color: '#faad14', fontSize: 16 }} />
                  <Text strong className="truncate">{displayName}</Text>
                </span>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Tag className="!m-0 !text-[11px]">{t('cloudExplorer.folder')}</Tag>
                  {!isVirtual ? (
                    <Popconfirm title={t('cloudExplorer.deleteFolderConfirm')} onConfirm={() => onDeleteFolder(f.path)}>
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={t('common.delete')} />
                    </Popconfirm>
                  ) : null}
                </div>
              </div>
              )
            })}

            {data.files.map((file) => (
              <div
                key={file.object_key}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg"
                style={{ border: `1px solid ${token.colorBorderSecondary}` }}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Checkbox checked={selectedKeys.includes(file.object_key)} onChange={() => onToggleSelect(file.object_key)} />
                  {file.url ? (
                    <img src={file.url} alt={file.name} className="w-7 h-7 rounded object-cover shrink-0" />
                  ) : (
                    <FileImageOutlined style={{ fontSize: 18, color: token.colorPrimary }} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{file.name}</div>
                    <Text type="secondary" style={{ fontSize: 11 }}>{formatBytes(file.size_bytes)}</Text>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {file.url && <CopyButton text={file.url} size="small" type="text" />}
                  <Tooltip title={t('cloudExplorer.renameFile')}>
                    <Button
                      size="small"
                      type="text"
                      icon={<EditOutlined />}
                      aria-label={t('cloudExplorer.renameFile')}
                      onClick={() => { setRenameTarget({ key: file.object_key, name: file.name }); setRenameDraft(file.name) }}
                    />
                  </Tooltip>
                  <Popconfirm title={t('cloudExplorer.deleteConfirm')} onConfirm={() => onDeleteFile(file.object_key)}>
                    <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={t('common.delete')} />
                  </Popconfirm>
                </div>
              </div>
            ))}
          </div>
        )}
      </Spin>

      <Modal
        open={folderModalOpen}
        title={t('cloudExplorer.newFolderTitle')}
        onCancel={() => setFolderModalOpen(false)}
        onOk={() => void submitNewFolder()}
        confirmLoading={submitting}
        okText={t('common.create')}
        cancelText={t('common.cancel')}
        destroyOnHidden
      >
        <Input
          autoFocus
          value={folderDraft}
          onChange={(e) => setFolderDraft(e.target.value)}
          onPressEnter={() => void submitNewFolder()}
          placeholder={t('cloudExplorer.newFolderPlaceholder')}
        />
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        title={t('cloudExplorer.renameFile')}
        onCancel={() => setRenameTarget(null)}
        onOk={() => void submitRename()}
        confirmLoading={submitting}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        destroyOnHidden
      >
        <Input
          autoFocus
          value={renameDraft}
          onChange={(e) => setRenameDraft(e.target.value)}
          onPressEnter={() => void submitRename()}
          placeholder={t('cloudExplorer.renamePlaceholder')}
        />
      </Modal>
    </Card>
  )
}
