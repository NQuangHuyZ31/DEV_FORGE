import React, { useRef } from 'react'
import { Button, Space, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadQrPng, downloadQrSvg, type QrErrorLevel } from '../utils/urlQr'

const { Text } = Typography

export interface QrPreviewCardProps {
  value: string
  size?: number
  level?: QrErrorLevel
  fgColor?: string
  bgColor?: string
  includeMargin?: boolean
  filenameBase?: string
  showPayloadCopy?: boolean
}

export const QrPreviewCard: React.FC<QrPreviewCardProps> = ({
  value,
  size = 200,
  level = 'M',
  fgColor = '#000000',
  bgColor = '#ffffff',
  includeMargin = true,
  filenameBase = 'devforge-qr',
  showPayloadCopy = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  if (!value.trim()) {
    return <Text type="secondary">Enter content to generate a QR code.</Text>
  }

  return (
    <Space direction="vertical" align="center" style={{ width: '100%' }} size="middle">
      <div className="p-3 rounded-lg inline-flex border border-black/10 dark:border-white/10" style={{ backgroundColor: bgColor }}>
        <QRCodeSVG
          ref={svgRef}
          value={value}
          size={size}
          level={level}
          fgColor={fgColor}
          bgColor={bgColor}
          includeMargin={includeMargin}
        />
      </div>

      <div className="hidden" aria-hidden="true">
        <QRCodeCanvas
          ref={canvasRef}
          value={value}
          size={Math.max(size, 512)}
          level={level}
          fgColor={fgColor}
          bgColor={bgColor}
          includeMargin={includeMargin}
        />
      </div>

      <Space wrap size="small">
        <Button icon={<DownloadOutlined />} type="primary" size="small" onClick={() => downloadQrPng(canvasRef.current, `${filenameBase}.png`)}>
          Download PNG
        </Button>
        <Button icon={<DownloadOutlined />} size="small" onClick={() => downloadQrSvg(svgRef.current, `${filenameBase}.svg`)}>
          Download SVG
        </Button>
        {showPayloadCopy && <CopyButton text={value} size="small" label="Copy Payload" />}
      </Space>
    </Space>
  )
}
