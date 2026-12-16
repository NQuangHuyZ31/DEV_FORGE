import React from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Tag } from 'antd'
import { ClearOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { UrlEncoderPanel } from './components/UrlEncoderPanel'
import { UrlParserPanel } from './components/UrlParserPanel'
import { UrlQrPanel } from './components/UrlQrPanel'
import { UrlUtmPanel } from './components/UrlUtmPanel'
import { useUrlEncoder } from './hooks/useUrlEncoder'

const SECTION_LABELS: Record<string, string> = {
  '/url-encoder': 'Encoder / Decoder',
  '/url-encoder/parser': 'URL Parser & Query',
  '/url-encoder/utm': 'UTM & QR Builder',
  '/url-encoder/qr': 'QR Code Generator',
}

export const UrlEncoderTool: React.FC = () => {
  const ue = useUrlEncoder()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const subKey = pathname === '/url-encoder/parser' ? 'parser' : pathname === '/url-encoder/utm' ? 'utm' : pathname === '/url-encoder/qr' ? 'qr' : 'encoder'
  const sectionLabel = t(`submenus.url-encoder.${subKey}`, { defaultValue: SECTION_LABELS[pathname] ?? 'Encoder / Decoder' })
  const isEncoder = pathname !== '/url-encoder/parser' && pathname !== '/url-encoder/utm' && pathname !== '/url-encoder/qr'

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.url-encoder.title')}
        description={t('toolMeta.url-encoder.desc')}
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            {isEncoder && (
              <Button icon={<ClearOutlined />} onClick={ue.handleClear} danger>
                {t('common.clear')}
              </Button>
            )}
          </>
        }
      />

      {pathname === '/url-encoder/parser' ? (
        <UrlParserPanel />
      ) : pathname === '/url-encoder/utm' ? (
        <UrlUtmPanel />
      ) : pathname === '/url-encoder/qr' ? (
        <UrlQrPanel />
      ) : (
        <UrlEncoderPanel
          action={ue.action}
          mode={ue.mode}
          spaceAsPlus={ue.spaceAsPlus}
          batchMode={ue.batchMode}
          input={ue.input}
          output={ue.output}
          error={ue.error}
          onActionChange={ue.handleActionChange}
          onModeChange={ue.handleModeChange}
          onSpaceAsPlusChange={ue.handleSpaceAsPlusChange}
          onBatchModeChange={ue.handleBatchModeChange}
          onInputChange={ue.handleInputChange}
        />
      )}
    </div>
  )
}
