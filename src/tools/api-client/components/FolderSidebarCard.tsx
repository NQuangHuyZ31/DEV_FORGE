import React, { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, Input, Space, Tag, Typography, message } from 'antd'
import { CheckOutlined, CloseOutlined, DeleteOutlined, DownOutlined, DownloadOutlined, EditOutlined, FolderAddOutlined, FolderOpenOutlined, RightOutlined, UploadOutlined } from '@ant-design/icons'
import type { ApiCollectionStore, ApiFolder } from '../types/apiClient'

const { Text } = Typography

export interface FolderSidebarCardProps {
  store: ApiCollectionStore
  activeFolderId: string
  onSelectFolder: (folderId: string) => void
  onCreateFolder: (name: string, parentId?: string | null) => void
  onRenameFolder: (folderId: string, name: string) => void
  onDeleteFolder: (folderId: string) => void
  onImportCollection: (rawJson: string) => Promise<boolean>
}

export const FolderSidebarCard: React.FC<FolderSidebarCardProps> = (props) => {
  const { t } = useTranslation()
  const [newFolderName, setNewFolderName] = useState('')
  const [addingParentId, setAddingParentId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set())
  const fileInputRef = useRef<HTMLInputElement>(null)

  const byParent = useMemo(() => {
    const map = new Map<string | null, ApiFolder[]>()
    for (const f of props.store.folders) {
      const pid = f.parentId && props.store.folders.some((p) => p.id === f.parentId) ? f.parentId : null
      map.set(pid, [...(map.get(pid) ?? []), f])
    }
    return map
  }, [props.store.folders])

  const handleExport = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(props.store, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'devforge-api-collections.json' }).click()
    URL.revokeObjectURL(url)
  }

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const renderBranch = (parentId: string | null, depth: number): React.ReactNode =>
    (byParent.get(parentId) ?? []).map((folder) => {
      const children = byParent.get(folder.id) ?? []
      const isCollapsed = collapsedIds.has(folder.id)
      const count = props.store.requests.filter((r) => r.folderId === folder.id).length
      const isSelected = folder.id === props.activeFolderId
      return (
        <div key={folder.id}>
          <div
            onClick={() => props.onSelectFolder(folder.id)}
            style={{ marginLeft: depth * 14 }}
            className={`flex items-center justify-between gap-1 p-1.5 rounded cursor-pointer border mb-1 ${
              isSelected ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
            }`}
          >
            {editingId === folder.id ? (
              <Space.Compact size="small" style={{ width: '100%' }} onClick={(e) => e.stopPropagation()}>
                <Input size="small" value={editingName} onChange={(e) => setEditingName(e.target.value)} />
                <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => { props.onRenameFolder(folder.id, editingName); setEditingId(null) }} />
                <Button size="small" icon={<CloseOutlined />} onClick={() => setEditingId(null)} />
              </Space.Compact>
            ) : (
              <>
                <Space size={4} className="min-w-0">
                  {children.length > 0 && (
                    <Button size="small" type="text" icon={isCollapsed ? <RightOutlined /> : <DownOutlined />} onClick={(e) => { e.stopPropagation(); toggleCollapse(folder.id) }} />
                  )}
                  <FolderOpenOutlined />
                  <Text strong={isSelected} className="truncate">{folder.name}</Text>
                  <Tag className="!m-0">{count}</Tag>
                </Space>
                <Space size={0} onClick={(e) => e.stopPropagation()}>
                  <Button size="small" type="text" title="Add Subfolder" aria-label={`Add subfolder to ${folder.name}`} icon={<FolderAddOutlined />} onClick={() => setAddingParentId(folder.id)} />
                  <Button size="small" type="text" aria-label={`Rename ${folder.name}`} icon={<EditOutlined />} onClick={() => { setEditingId(folder.id); setEditingName(folder.name) }} />
                  {props.store.folders.length > 1 && <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => props.onDeleteFolder(folder.id)} />}
                </Space>
              </>
            )}
          </div>
          {!isCollapsed && children.length > 0 && renderBranch(folder.id, depth + 1)}
        </div>
      )
    })

  return (
    <Card
      title={<Text strong>{t('apiClient.foldersTitle', { count: props.store.folders.length })}</Text>}
      extra={
        <Space size={4}>
          <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            void file.text().then(async (txt) => {
              const ok = await props.onImportCollection(txt)
              if (ok) message.success('Collection imported')
              else message.error('Invalid DevForge or Postman v2.1 JSON')
            })
            e.target.value = ''
          }} />
          <Button size="small" icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>{t('common.import')}</Button>
          <Button size="small" icon={<DownloadOutlined />} onClick={handleExport}>{t('common.export')}</Button>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="small">
        {addingParentId && (
          <div className="flex items-center justify-between text-xs">
            <Text type="secondary">{t('apiClient.subfolderIn')} <strong>{props.store.folders.find((f) => f.id === addingParentId)?.name}</strong></Text>
            <Button size="small" type="link" onClick={() => setAddingParentId(null)}>{t('apiClient.root')}</Button>
          </div>
        )}
        <Space.Compact style={{ width: '100%' }}>
          <Input
            size="small"
            placeholder={addingParentId ? t('apiClient.newSubfolderPlaceholder') : t('apiClient.newFolderPlaceholder')}
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onPressEnter={() => { props.onCreateFolder(newFolderName, addingParentId); setNewFolderName(''); setAddingParentId(null) }}
          />
          <Button size="small" type="primary" icon={<FolderAddOutlined />} onClick={() => { props.onCreateFolder(newFolderName, addingParentId); setNewFolderName(''); setAddingParentId(null) }}>
            {t('common.add')}
          </Button>
        </Space.Compact>
        <div className="mt-1">{renderBranch(null, 0)}</div>
      </Space>
    </Card>
  )
}
