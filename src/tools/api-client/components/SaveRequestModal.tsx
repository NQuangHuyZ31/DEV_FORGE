import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Input, Modal, Select, Space, Typography } from 'antd'
import { FolderAddOutlined, SaveOutlined } from '@ant-design/icons'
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
      okText="Save Request"
      cancelText="Cancel"
      okButtonProps={{ disabled: !name.trim() }}
      title={
        <Space>
          <SaveOutlined />
          <span>Save Request to Folder</span>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <Text strong>Request Name:</Text>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Get User Profile" className="mt-1" />
        </div>

        <div>
          <Text strong>Select Folder:</Text>
          <Select value={activeFolderId} onChange={setFolderId} style={{ width: '100%', marginTop: 6 }} options={folderOptions} />
        </div>

        <div>
          <Text type="secondary" className="text-xs">Or create a subfolder inside selected folder:</Text>
          <Space.Compact style={{ width: '100%', marginTop: 4 }}>
            <Input size="small" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder="New subfolder name..." />
            <Button
              size="small"
              icon={<FolderAddOutlined />}
              onClick={() => {
                if (!newFolder.trim()) return
                onCreateFolder(newFolder, activeFolderId)
                setNewFolder('')
              }}
            >
              Create
            </Button>
          </Space.Compact>
        </div>
      </Space>
    </Modal>
  )
}
