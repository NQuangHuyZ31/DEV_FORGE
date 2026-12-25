import React from 'react'
import { Button, Col, Row, Spin, Tag } from 'antd'
import { CloudOutlined, LinkOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AuthRequiredAlert } from '@/core/components/common/AuthRequiredAlert'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAsyncData } from '@/core/hooks/useAsyncData'
import { useAuth } from '@/core/hooks/useAuth'
import { AwsS3ConnectionCard } from './components/AwsS3ConnectionCard'
import { CloudinaryConnectionCard } from './components/CloudinaryConnectionCard'
import { cloudConnectionsApi } from './services/cloudConnectionsApi'
import type { CloudConnection } from './types'

export const CloudStorageTool: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { data: connections, loading, refresh: refreshConnections } = useAsyncData<CloudConnection[]>({
    enabled: Boolean(user),
    initialData: [],
    fetcher: () => cloudConnectionsApi.listConnections(),
    deps: [user?.id],
  })

  const s3Conn = connections.find((c) => c.provider === 'aws_s3') ?? null
  const cloudinaryConn = connections.find((c) => c.provider === 'cloudinary') ?? null
  const connectedCount = Number(Boolean(s3Conn)) + Number(Boolean(cloudinaryConn))

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.cloud-storage.title')}
        description={t('toolMeta.cloud-storage.desc')}
        extra={
          user ? (
            <Tag color={connectedCount > 0 ? 'green' : 'default'} style={{ marginInlineEnd: 0 }}>
              <CloudOutlined /> {connectedCount}/2
            </Tag>
          ) : undefined
        }
      />

      {!user ? (
        <AuthRequiredAlert
          className="mt-3.5"
          title={t('integrations.cloudLoginRequiredTitle')}
          description={t('integrations.cloudLoginRequiredDesc')}
          action={
            <Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate('/login')}>
              {t('auth.signIn')}
            </Button>
          }
        />
      ) : (
        <Spin spinning={loading}>
          <Row gutter={[16, 16]} style={{ marginTop: 14 }}>
            <Col xs={24} lg={12}>
              <AwsS3ConnectionCard connection={s3Conn} onRefresh={refreshConnections} />
            </Col>
            <Col xs={24} lg={12}>
              <CloudinaryConnectionCard connection={cloudinaryConn} onRefresh={refreshConnections} />
            </Col>
          </Row>
        </Spin>
      )}
    </div>
  )
}
