import React, { useState } from 'react'
import { Button, Card, Input, Space, Tag, Typography } from 'antd'
import { CheckOutlined, CloseOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, FolderAddOutlined, FolderOpenOutlined } from '@ant-design/icons'
import type { ApiCollectionStore } from '../types/apiClient'

const { Text } = Typography

export interface FolderSidebarCardProps {
  store: ApiCollectionStore
  activeFolderId: string
  onSelectFolder: (folderId: string) => void
  onCreateFolder: (name: string) => void
  onRenameFolder: (folderId: string, name: string) => void
  onDeleteFolder: (folderId: string) => void
}

export const FolderSidebarCard: React.FC<FolderSidebarCardProps> = (props) => {
  const [newFolderName, setNewFolderName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  const handleExport = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(props.store, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'devforge-api-collections.json' }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card
      title={<Text strong>Folders ({props.store.folders.length})</Text>}
      extra={<Button size="small" icon={<DownloadOutlined />} onClick={handleExport}>Export</Button>}
    >
      <Space direction="vertical" style={{ width: '100%' }} size="small">
        <Space.Compact style={{ width: '100%' }}>
          <Input
            size="small"
            placeholder="New folder name..."
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onPressEnter={() => { props.onCreateFolder(newFolderName); setNewFolderName('') }}
          />
          <Button size="small" type="primary" icon={<FolderAddOutlined />} onClick={() => { props.onCreateFolder(newFolderName); setNewFolderName('') }}>
            Add
          </Button>
        </Space.Compact>

        <div className="flex flex-col gap-1.5 mt-2">
          {props.store.folders.map((folder) => {
            const count = props.store.requests.filter((r) => r.folderId === folder.id).length
            const isSelected = folder.id === props.activeFolderId
            const isEditing = editingId === folder.id
            return (
              <div
                key={folder.id}
                onClick={() => props.onSelectFolder(folder.id)}
                className={`flex items-center justify-between gap-2 p-2 rounded cursor-pointer border ${
                  isSelected ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
                }`}
              >
                {isEditing ? (
                  <Space.Compact style={{ width: '100%' }} onClick={(e) => e.stopPropagation()}>
                    <Input size="small" value={editingName} onChange={(e) => setEditingName(e.target.value)} />
                    <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => { props.onRenameFolder(folder.id, editingName); setEditingId(null) }} />
                    <Button size="small" icon={<CloseOutlined />} onClick={() => setEditingId(null)} />
                  </Space.Compact>
                ) : (
                  <>
                    <Space size="small" className="min-w-0">
                      <FolderOpenOutlined />
                      <Text strong={isSelected} className="truncate">{folder.name}</Text>
                      <Tag>{count}</Tag>
                    </Space>
                    <Space size={2} onClick={(e) => e.stopPropagation()}>
                      <Button size="small" type="text" aria-label={`Rename ${folder.name}`} icon={<EditOutlined />} onClick={() => { setEditingId(folder.id); setEditingName(folder.name) }} />
                      {props.store.folders.length > 1 && (
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => props.onDeleteFolder(folder.id)} />
                      )}
                    </Space>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </Space>
    </Card>
  )
}
