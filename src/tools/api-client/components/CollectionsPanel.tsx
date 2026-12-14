import React, { useState } from 'react'
import { Button, Card, Col, Empty, Input, Row, Space, Tag, Typography } from 'antd'
import {
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FolderAddOutlined,
  FolderOpenOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons'
import { HTTP_METHOD_COLORS } from '../configs/httpMethods'
import type { ApiCollectionStore, SavedApiRequest } from '../types/apiClient'

const { Text } = Typography

export interface CollectionsPanelProps {
  store: ApiCollectionStore
  syncMode?: 'cloud' | 'local'
  onCreateFolder: (name: string) => void
  onDeleteFolder: (folderId: string) => void
  onLoadRequest: (saved: SavedApiRequest) => void
  onDuplicateRequest: (requestId: string) => void
  onDeleteRequest: (requestId: string) => void
  onOpenSaveModal: () => void
}

export const CollectionsPanel: React.FC<CollectionsPanelProps> = (props) => {
  const [newFolderName, setNewFolderName] = useState('')
  const [selectedFolderId, setSelectedFolderId] = useState<string>(props.store.folders[0]?.id ?? 'default')

  const activeFolderId = props.store.folders.some((f) => f.id === selectedFolderId)
    ? selectedFolderId
    : (props.store.folders[0]?.id ?? 'default')

  const folderRequests = props.store.requests.filter((r) => r.folderId === activeFolderId)

  const handleExport = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(props.store, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'devforge-api-collections.json' }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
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
                const isSelected = folder.id === activeFolderId
                return (
                  <div
                    key={folder.id}
                    onClick={() => setSelectedFolderId(folder.id)}
                    className={`flex items-center justify-between gap-2 p-2 rounded cursor-pointer border ${
                      isSelected ? 'border-blue-500 bg-blue-500/10' : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <Space size="small">
                      <FolderOpenOutlined />
                      <Text strong={isSelected}>{folder.name}</Text>
                      <Tag>{count}</Tag>
                    </Space>
                    {props.store.folders.length > 1 && (
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={(e) => { e.stopPropagation(); props.onDeleteFolder(folder.id) }} />
                    )}
                  </div>
                )
              })}
            </div>
          </Space>
        </Card>
      </Col>

      <Col xs={24} md={16}>
        <Card
          title={
            <Space>
              <Text strong>Saved Requests ({folderRequests.length})</Text>
              <Tag color={props.syncMode === 'cloud' ? 'green' : 'default'}>
                {props.syncMode === 'cloud' ? 'Cloud Synced' : 'Local Storage'}
              </Tag>
            </Space>
          }
          extra={
            <Button size="small" type="primary" onClick={props.onOpenSaveModal}>
              Save Current Request
            </Button>
          }
        >
          {folderRequests.length === 0 ? (
            <Empty description="No requests saved in this folder yet" />
          ) : (
            <div className="flex flex-col gap-2">
              {folderRequests.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded border border-black/10 dark:border-white/10"
                >
                  <div className="min-w-0">
                    <Space size="small">
                      <Tag color={HTTP_METHOD_COLORS[item.request.method]}>{item.request.method}</Tag>
                      <Text strong>{item.name}</Text>
                    </Space>
                    <div className="text-xs opacity-70 truncate mt-1 monospace-editor">{item.request.url}</div>
                  </div>
                  <Space size="small" className="shrink-0">
                    <Button size="small" type="primary" icon={<PlayCircleOutlined />} onClick={() => props.onLoadRequest(item)}>
                      Open
                    </Button>
                    <Button size="small" icon={<CopyOutlined />} onClick={() => props.onDuplicateRequest(item.id)} />
                    <Button size="small" danger icon={<DeleteOutlined />} onClick={() => props.onDeleteRequest(item.id)} />
                  </Space>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Col>
    </Row>
  )
}
