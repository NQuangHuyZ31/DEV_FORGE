import React from 'react'
import { Button, Card, Input, Select, Space, Tag, Tooltip, Typography } from 'antd'
import { CodeOutlined, SaveOutlined, SendOutlined, StopOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { HttpMethod } from '@/core/types/http'
import { HTTP_METHOD_COLORS } from '../configs/httpMethods'
import type { ApiEnvironmentProfile } from '../types/apiClient'

const { Text } = Typography

interface RequestUrlBarProps {
  method: HttpMethod
  onMethodChange: (m: HttpMethod) => void
  url: string
  onUrlChange: (url: string) => void
  loading: boolean
  onSend: () => void
  onCancel: () => void
  useProxy: boolean
  onUseProxyChange: (useProxy: boolean) => void
  envProfiles?: ApiEnvironmentProfile[]
  activeEnvId?: string
  onSelectEnv?: (id: string) => void
  onOpenImportCurl: () => void
  onOpenSaveModal: () => void
}

export const RequestUrlBar: React.FC<RequestUrlBarProps> = ({
  method,
  onMethodChange,
  url,
  onUrlChange,
  loading,
  onSend,
  onCancel,
  useProxy,
  onUseProxyChange,
  envProfiles = [],
  activeEnvId,
  onSelectEnv,
  onOpenImportCurl,
  onOpenSaveModal,
}) => {
  const { t } = useTranslation()
  return (
    <Card style={{ margin: '16px 0' }} className="url-bar-card">
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder={t('apiClient.urlPlaceholder')}
          onPressEnter={onSend}
          className="monospace-editor sm:order-2 sm:flex-1"
        />
        <div className="flex gap-2 sm:contents">
          <Select
            value={method}
            onChange={(val) => onMethodChange(val as HttpMethod)}
            className="flex-1 sm:flex-none sm:w-[120px] sm:order-1 font-bold"
            options={(Object.keys(HTTP_METHOD_COLORS) as HttpMethod[]).map((m) => ({
              value: m,
              label: <span style={{ color: HTTP_METHOD_COLORS[m] }}>{m}</span>,
            }))}
          />
          {loading ? (
            <Button type="primary" danger icon={<StopOutlined />} onClick={onCancel} className="sm:order-3">
              {t('apiClient.cancel')}
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={onSend}
              className="sm:order-3"
              style={{ background: HTTP_METHOD_COLORS[method], borderColor: HTTP_METHOD_COLORS[method] }}
            >
              {t('apiClient.send')}
            </Button>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center mt-2.5 flex-wrap gap-2">
        <Space size="small" wrap>
          <Tooltip title={t('apiClient.corsTooltip')}>
            <Tag.CheckableTag
              checked={useProxy}
              onChange={onUseProxyChange}
              style={{
                borderRadius: 4,
                padding: '2px 10px',
                border: useProxy ? '1px solid #722ed1' : '1px solid rgba(140, 140, 140, 0.35)',
                background: useProxy ? 'rgba(114, 46, 209, 0.2)' : 'transparent',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              <ThunderboltOutlined style={{ color: useProxy ? '#722ed1' : '#8c8c8c', marginRight: 5 }} />
              {useProxy ? t('apiClient.proxyOn') : t('apiClient.proxyOff')}
            </Tag.CheckableTag>
          </Tooltip>
          {useProxy && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('apiClient.proxyNote')}
            </Text>
          )}
        </Space>
        <Space size="small" wrap>
          {envProfiles.length > 0 && onSelectEnv && (
            <Select
              size="small"
              aria-label="Active Environment"
              value={activeEnvId}
              onChange={onSelectEnv}
              style={{ width: 130 }}
              options={envProfiles.map((p) => ({ value: p.id, label: `Env: ${p.name}` }))}
            />
          )}
          <Button size="small" icon={<CodeOutlined />} onClick={onOpenImportCurl}>
            {t('apiClient.importCurl')}
          </Button>
          <Button size="small" icon={<SaveOutlined />} onClick={onOpenSaveModal}>
            {t('apiClient.save')}
          </Button>
        </Space>
      </div>
    </Card>
  )
}
