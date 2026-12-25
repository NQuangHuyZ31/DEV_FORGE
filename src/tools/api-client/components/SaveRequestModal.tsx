import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Input, Modal, Select, Space, Typography } from 'antd'
import { FolderAddOutlined, SaveOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ApiFolder } from '../types/apiClient'
import { formatFolderOptions } from '../utils/folderTree'

const { Text } = Typography

export interface SaveRequestModalProps {
  open: boolean
  folders: ApiFolder[]
  initialName?: string
  initialFolderId?: string
  onCancel: () => void
  onCreateFolder: (name: string, parentId?: string | null) => void
  onSave: (name: string, folderId: string) => void
}

export const SaveRequestModal: React.FC<SaveRequestModalProps> = ({
  open,
  folders,
  initialName,
  initialFolderId,
  onCancel,
  onCreateFolder,
  onSave,
}) => {
  const { t } = useTranslation()
  const [name, setName] = useState(initialName || 'New Request')
  const [folderId, setFolderId] = useState(initialFolderId || folders[0]?.id || 'default')
  const [newFolder, setNewFolder] = useState('')
  const prevOpenRef = useRef(false)

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setName(initialName || 'New Request')
      setFolderId(initialFolderId || folders[0]?.id || 'default')
      setNewFolder('')
    }
    prevOpenRef.current = open
  }, [open, initialName, initialFolderId, folders])

  const activeFolderId = folders.some((f) => f.id === folderId) ? folderId : (folders[0]?.id ?? 'default')
  const folderOptions = useMemo(() => formatFolderOptions(folders), [folders])

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={() => onSave(name, activeFolderId)}
      okText={t('apiClient.saveReqBtn')}
      cancelText={t('common.cancel')}
      okButtonProps={{ disabled: !name.trim() }}
      title={
        <Space>
          <SaveOutlined />
          <span>{t('apiClient.saveReqModalTitle')}</span>
        </Space>
      }
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <Text strong>{t('apiClient.reqNameLabel')}</Text>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('apiClient.reqNamePlaceholder')} className="mt-1" />
        </div>

        <div>
          <Text strong>{t('apiClient.selectFolderLabel')}</Text>
          <Select value={activeFolderId} onChange={setFolderId} style={{ width: '100%', marginTop: 6 }} options={folderOptions} />
        </div>

        <div>
          <Text type="secondary" className="text-xs">{t('apiClient.createSubfolderHint')}</Text>
          <Space.Compact style={{ width: '100%', marginTop: 4 }}>
            <Input size="small" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder={t('apiClient.newSubfolderPlaceholder')} />
            <Button
              size="small"
              icon={<FolderAddOutlined />}
              onClick={() => {
                if (!newFolder.trim()) return
                onCreateFolder(newFolder, activeFolderId)
                setNewFolder('')
              }}
            >
              {t('apiClient.create')}
            </Button>
          </Space.Compact>
        </div>
      </Space>
    </Modal>
  )
}
