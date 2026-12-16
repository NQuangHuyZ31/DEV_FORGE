import React from 'react'
import { Space, Tooltip, Typography, message } from 'antd'

const { Text } = Typography

export interface ColorPaletteStripProps {
  colors: string[]
}

export const ColorPaletteStrip: React.FC<ColorPaletteStripProps> = ({ colors }) => {
  if (colors.length === 0) return null

  const handleCopy = (hex: string) => {
    void navigator.clipboard?.writeText(hex)
    message.success(`Copied ${hex}`)
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mt-3 pt-2 border-t border-black/10 dark:border-white/10">
      <Text type="secondary" className="text-xs">Palette:</Text>
      <Space size={6} wrap>
        {colors.map((hex) => (
          <Tooltip key={hex} title={`Copy ${hex}`}>
            <button
              type="button"
              onClick={() => handleCopy(hex)}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-black/15 dark:border-white/15 cursor-pointer text-xs monospace-editor bg-transparent"
            >
              <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: hex }} />
              {hex}
            </button>
          </Tooltip>
        ))}
      </Space>
    </div>
  )
}
