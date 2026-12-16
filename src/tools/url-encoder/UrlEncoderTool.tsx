import React from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Tag } from 'antd'
import { ClearOutlined } from '@ant-design/icons'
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
  const { pathname } = useLocation()
  const sectionLabel = SECTION_LABELS[pathname] ?? 'Encoder / Decoder'
  const isEncoder = pathname !== '/url-encoder/parser' && pathname !== '/url-encoder/utm' && pathname !== '/url-encoder/qr'

  return (
    <div className="tool-container">
      <ToolHeader
        title="URL & Query Suite"
        description="Encode/decode URLs (with Form + & Batch mode), inspect/edit query parameters, and build UTM links with QR codes."
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            {isEncoder && (
              <Button icon={<ClearOutlined />} onClick={ue.handleClear} danger>
                Clear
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
