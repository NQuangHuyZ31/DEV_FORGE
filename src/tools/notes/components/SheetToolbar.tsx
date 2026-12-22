import React, { useRef } from 'react'
import { Button, Input, Space, Switch, Typography } from 'antd'
import {
  DownloadOutlined,
  PlusOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

export interface SheetToolbarProps {
  importing: boolean
  searchTerm: string
  wrapText: boolean
  freezeHeader: boolean
  onImportFile: (file: File) => void
  onExportXlsx: () => void
  onExportCsv: () => void
  onAddRow: () => void
  onAddCol: () => void
  onSortAsc: () => void
  onSortDesc: () => void
  onSearchChange: (val: string) => void
  onToggleWrap: (val: boolean) => void
  onToggleFreeze: (val: boolean) => void
}

export const SheetToolbar: React.FC<SheetToolbarProps> = (p) => {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border border-black/10 dark:border-white/10">
      <Space size="small" wrap>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) p.onImportFile(file)
            e.target.value = ''
          }}
        />
        <Button size="small" icon={<UploadOutlined />} loading={p.importing} onClick={() => fileInputRef.current?.click()}>
          {t('notesSheet.importBtn')}
        </Button>
        <Button size="small" icon={<DownloadOutlined />} onClick={p.onExportXlsx}>.xlsx</Button>
        <Button size="small" icon={<DownloadOutlined />} onClick={p.onExportCsv}>.csv</Button>
        <Button size="small" icon={<PlusOutlined />} onClick={p.onAddRow}>{t('notesSheet.addRow')}</Button>
        <Button size="small" icon={<PlusOutlined />} onClick={p.onAddCol}>{t('notesSheet.addCol')}</Button>
        <Button size="small" icon={<SortAscendingOutlined />} onClick={p.onSortAsc} />
        <Button size="small" icon={<SortDescendingOutlined />} onClick={p.onSortDesc} />
      </Space>
      <Space size="small" wrap>
        <Input
          size="small"
          allowClear
          prefix={<SearchOutlined />}
          placeholder={t('notesSheet.searchSheet')}
          value={p.searchTerm}
          onChange={(e) => p.onSearchChange(e.target.value)}
          className="w-36"
        />
        <Space size={4}>
          <Text className="text-xs">{t('notesSheet.wrapText')}</Text>
          <Switch size="small" checked={p.wrapText} onChange={p.onToggleWrap} />
        </Space>
        <Space size={4}>
          <Text className="text-xs">{t('notesSheet.freezeHeader')}</Text>
          <Switch size="small" checked={p.freezeHeader} onChange={p.onToggleFreeze} />
        </Space>
      </Space>
    </div>
  )
}
