import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, Col, Empty, Row, Select, Space, Tag, Typography } from 'antd'
import { CopyOutlined, DeleteOutlined, PlayCircleOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { HTTP_METHOD_COLORS } from '../configs/httpMethods'
import type { ApiCollectionStore, SavedApiRequest } from '../types/apiClient'
import { collectDescendantFolderIds, formatFolderOptions } from '../utils/folderTree'
import { FolderSidebarCard } from './FolderSidebarCard'

const { Text } = Typography

export interface CollectionsPanelProps {
  store: ApiCollectionStore
  syncMode?: 'cloud' | 'local'
  onCreateFolder: (name: string, parentId?: string | null) => void
  onRenameFolder: (folderId: string, name: string) => void
  onDeleteFolder: (folderId: string) => void
  onImportCollection: (rawJson: string) => Promise<boolean>
  onRunFolder: (folderName: string, requests: SavedApiRequest[]) => void
  onLoadRequest: (saved: SavedApiRequest) => void
  onMoveRequest: (saved: SavedApiRequest, targetFolderId: string) => void
  onDuplicateRequest: (requestId: string) => void
  onDeleteRequest: (requestId: string) => void
  onOpenSaveModal: (folderId?: string) => void
}

export const CollectionsPanel: React.FC<CollectionsPanelProps> = (props) => {
  const { t } = useTranslation()
  const [selectedFolderId, setSelectedFolderId] = useState<string>(props.store.folders[0]?.id ?? 'default')

  const activeFolderId = props.store.folders.some((f) => f.id === selectedFolderId)
    ? selectedFolderId
    : (props.store.folders[0]?.id ?? 'default')

  const activeFolder = props.store.folders.find((f) => f.id === activeFolderId)
  const folderOptions = useMemo(() => formatFolderOptions(props.store.folders), [props.store.folders])
  const scopedIds = useMemo(() => new Set(collectDescendantFolderIds(props.store.folders, activeFolderId)), [props.store.folders, activeFolderId])
  const folderRequests = props.store.requests.filter((r) => scopedIds.has(r.folderId))

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={9}>
        <FolderSidebarCard
          store={props.store}
          activeFolderId={activeFolderId}
          onSelectFolder={setSelectedFolderId}
          onCreateFolder={props.onCreateFolder}
          onRenameFolder={props.onRenameFolder}
          onDeleteFolder={props.onDeleteFolder}
          onImportCollection={props.onImportCollection}
        />
      </Col>

      <Col xs={24} md={15}>
        <Card
          title={
            <Space wrap>
              <Text strong>{t('apiClient.savedReqTitle', { count: folderRequests.length })}</Text>
              <Tag color={props.syncMode === 'cloud' ? 'green' : 'default'}>
                {props.syncMode === 'cloud' ? t('notes.cloudSynced') : t('notes.localStorage')}
              </Tag>
            </Space>
          }
          extra={
            <Space size="small">
              <Button
                size="small"
                icon={<ThunderboltOutlined />}
                disabled={folderRequests.length === 0}
                onClick={() => props.onRunFolder(activeFolder?.name ?? 'Folder', folderRequests)}
              >
                {t('apiClient.runFolder')}
              </Button>
              <Button size="small" type="primary" onClick={() => props.onOpenSaveModal(activeFolderId)}>
                {t('apiClient.saveCurrentReq')}
              </Button>
            </Space>
          }
        >
          {folderRequests.length === 0 ? (
            <Empty description={t('apiClient.noRequests')} />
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
                  <Space size="small" wrap className="shrink-0">
                    <Select
                      size="small"
                      aria-label={`Move ${item.name} to folder`}
                      value={item.folderId}
                      style={{ width: 150 }}
                      onChange={(targetId) => targetId !== item.folderId && props.onMoveRequest(item, targetId)}
                      options={folderOptions}
                    />
                    <Button size="small" type="primary" icon={<PlayCircleOutlined />} onClick={() => props.onLoadRequest(item)}>
                      {t('apiClient.open')}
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
