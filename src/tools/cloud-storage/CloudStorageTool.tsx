import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Col, Row, Spin, Tabs, Tag } from 'antd'
import { CloudOutlined, DatabaseOutlined, FolderOpenOutlined, LinkOutlined, SettingOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAuth } from '@/core/hooks/useAuth'
import { AwsS3ConnectionCard } from './components/AwsS3ConnectionCard'
import { CloudinaryConnectionCard } from './components/CloudinaryConnectionCard'
import { GoogleDriveConnectionCard } from './components/GoogleDriveConnectionCard'
import { CloudDualPaneExplorer } from './components/CloudDualPaneExplorer'
import { CloudStorageOverview } from './components/CloudStorageOverview'
import { cloudConnectionsApi } from './services/cloudConnectionsApi'
import type { CloudConnection } from './types'

export const CloudStorageTool: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const [connections, setConnections] = useState<CloudConnection[]>([])
  const [loading, setLoading] = useState(false)

  const activeTab = location.pathname.startsWith('/cloud-storage/explorer')
    ? 'explorer'
    : location.pathname.startsWith('/cloud-storage/overview')
      ? 'overview'
      : 'connections'

  const refreshConnections = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const list = await cloudConnectionsApi.listConnections()
      setConnections(list)
    } catch { /* ignore */ } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    let active = true
    void cloudConnectionsApi.listConnections()
      .then((list) => { if (active) setConnections(list) })
      .catch(() => { /* ignore */ })
    return () => { active = false }
  }, [user])

  const s3Conn = connections.find((c) => c.provider === 'aws_s3') ?? null
  const cloudinaryConn = connections.find((c) => c.provider === 'cloudinary') ?? null
  const gdriveConn = connections.find((c) => c.provider === 'google_drive') ?? null
  const connectedCount = Number(Boolean(s3Conn)) + Number(Boolean(cloudinaryConn)) + Number(Boolean(gdriveConn))

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.cloud-storage.title')}
        description={t('toolMeta.cloud-storage.desc')}
        extra={
          user ? (
            <Tag color={connectedCount > 0 ? 'green' : 'default'} style={{ marginInlineEnd: 0 }}>
              <CloudOutlined /> {connectedCount}/3
            </Tag>
          ) : undefined
        }
      />

      {!user ? (
        <Alert
          type="info"
          showIcon
          style={{ marginTop: 14 }}
          message={t('integrations.cloudLoginRequiredTitle')}
          description={t('integrations.cloudLoginRequiredDesc')}
          action={
            <Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate('/login')}>
              {t('auth.signIn')}
            </Button>
          }
        />
      ) : (
        <Tabs
          activeKey={activeTab}
          style={{ marginTop: 10 }}
          onChange={(key) =>
            void navigate(
              key === 'explorer'
                ? '/cloud-storage/explorer'
                : key === 'overview'
                  ? '/cloud-storage/overview'
                  : '/cloud-storage',
            )
          }
          items={[
            {
              key: 'connections',
              label: (
                <span>
                  <SettingOutlined /> {t('cloudExplorer.tabConnections')}
                </span>
              ),
              children: (
                <Spin spinning={loading}>
                  <Row gutter={[16, 16]}>
                    <Col xs={24} lg={12}>
                      <AwsS3ConnectionCard connection={s3Conn} onRefresh={refreshConnections} />
                    </Col>
                    <Col xs={24} lg={12}>
                      <CloudinaryConnectionCard connection={cloudinaryConn} onRefresh={refreshConnections} />
                    </Col>
                    <Col xs={24}>
                      <GoogleDriveConnectionCard connection={gdriveConn} onRefresh={refreshConnections} />
                    </Col>
                  </Row>
                </Spin>
              ),
            },
            {
              key: 'explorer',
              label: (
                <span>
                  <FolderOpenOutlined /> {t('cloudExplorer.tabExplorer')}
                </span>
              ),
              children: <CloudDualPaneExplorer connections={connections} />,
            },
            {
              key: 'overview',
              label: (
                <span>
                  <DatabaseOutlined /> {t('cloudExplorer.tabOverview')}
                </span>
              ),
              children: <CloudStorageOverview connections={connections} />,
            },
          ]}
        />
      )}
    </div>
  )
}
