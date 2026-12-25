import React, { useState } from 'react'
import { Button, Card, Input, Space, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined, FolderAddOutlined, FolderOpenOutlined, PushpinOutlined } from '@ant-design/icons'
import type { NoteFolder, NoteItem } from '../types/notes'

const { Text } = Typography

export interface NoteFolderSidebarProps {
  folders: NoteFolder[]
  notes: NoteItem[]
  activeFilter: string
  onSelectFilter: (filter: string) => void
  onCreateFolder: (name: string) => void
  onRenameFolder: (folderId: string, name: string) => void
  onDeleteFolder: (folderId: string) => void
}

export const NoteFolderSidebar: React.FC<NoteFolderSidebarProps> = (props) => {
  const { t } = useTranslation()
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const pinnedCount = props.notes.filter((n) => n.isPinned).length

  return (
    <Card size="small" title={<Text strong>{t('notesPanel.folders')}</Text>}>
      <Space orientation="vertical" style={{ width: '100%' }} size="small">
        <Space.Compact style={{ width: '100%' }}>
          <Input
            size="small"
            placeholder={t('notesPanel.newFolder')}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onPressEnter={() => { props.onCreateFolder(newName); setNewName('') }}
          />
          <Button size="small" type="primary" icon={<FolderAddOutlined />} onClick={() => { props.onCreateFolder(newName); setNewName('') }}>
            {t('common.add')}
          </Button>
        </Space.Compact>

        <div
          onClick={() => props.onSelectFilter('all')}
          className={`flex items-center justify-between p-2 rounded cursor-pointer border ${
            props.activeFilter === 'all' ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
          }`}
        >
          <Text strong={props.activeFilter === 'all'}>{t('notesPanel.allNotes')}</Text>
          <Tag>{props.notes.length}</Tag>
        </div>

        <div
          onClick={() => props.onSelectFilter('pinned')}
          className={`flex items-center justify-between p-2 rounded cursor-pointer border ${
            props.activeFilter === 'pinned' ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
          }`}
        >
          <Space size="small"><PushpinOutlined /><Text strong={props.activeFilter === 'pinned'}>{t('notesPanel.pinned')}</Text></Space>
          <Tag color="gold">{pinnedCount}</Tag>
        </div>

        {props.folders.map((folder) => {
          const count = props.notes.filter((n) => n.folderId === folder.id).length
          const isSelected = props.activeFilter === folder.id
          return (
            <div
              key={folder.id}
              onClick={() => props.onSelectFilter(folder.id)}
              className={`flex items-center justify-between gap-1 p-2 rounded cursor-pointer border ${
                isSelected ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
              }`}
            >
              {editingId === folder.id ? (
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
                    {props.folders.length > 1 && (
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => props.onDeleteFolder(folder.id)} />
                    )}
                  </Space>
                </>
              )}
            </div>
          )
        })}
      </Space>
    </Card>
  )
}
