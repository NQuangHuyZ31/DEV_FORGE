import React, { useCallback, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Alert, Button, Tag } from 'antd'
import { DownloadOutlined, InfoCircleOutlined, UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { downloadBlob, readTextFile } from '@/core/utils/file'
import { Base64FileTab } from './components/Base64FileTab'
import { Base64HexTab } from './components/Base64HexTab'
import { Base64TextTab } from './components/Base64TextTab'
import { Base64TokenTab } from './components/Base64TokenTab'
import { BASE64_SECTION_LABELS } from './configs/sectionLabels'

export const Base64Tool: React.FC = () => {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const exportGetterRef = useRef<(() => { content: string; filename: string }) | null>(null)
  const [importedText, setImportedText] = useState<string | undefined>(undefined)
  const [importSeq, setImportSeq] = useState<number>(0)

  const subKey = pathname === '/base64/file' ? 'file' : pathname === '/base64/bytes' ? 'bytes' : pathname === '/base64/tokens' ? 'tokens' : 'text'
  const sectionLabel = t(`submenus.base64.${subKey}`, { defaultValue: BASE64_SECTION_LABELS[pathname] ?? 'Text / String' })

  const handleRegisterExport = useCallback((getter: () => { content: string; filename: string }) => {
    exportGetterRef.current = getter
  }, [])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const content = await readTextFile(file)
      setImportedText(content)
      setImportSeq((seq) => seq + 1)
      e.target.value = ''
    }
  }

  const handleExportClick = () => {
    const payload = exportGetterRef.current?.()
    if (!payload || !payload.content.trim()) return
    downloadBlob(payload.content, payload.filename, 'text/plain;charset=utf-8')
  }

  return (
    <div className="tool-container">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.b64,.jwt,.token,.json,text/plain"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        aria-label="Import text file"
      />

      <ToolHeader
        title={t('toolMeta.base64.title')}
        description={t('toolMeta.base64.desc')}
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            {pathname !== '/base64/file' && (
              <Button icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>{t('common.import')}</Button>
            )}
            <Button icon={<DownloadOutlined />} onClick={handleExportClick}>{t('common.export')}</Button>
          </>
        }
      />

      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        message="Data Representation Notice"
        description="Base64 converts binary and text data into safe ASCII characters for storage or transmission. It is NOT cryptographic encryption."
        style={{ margin: '14px 0' }}
      />

      {pathname === '/base64/file' ? (
        <Base64FileTab onRegisterExport={handleRegisterExport} />
      ) : pathname === '/base64/hex' ? (
        <Base64HexTab key={importSeq} defaultHex={importedText} onRegisterExport={handleRegisterExport} />
      ) : pathname === '/base64/token' ? (
        <Base64TokenTab key={importSeq} defaultToken={importedText} onRegisterExport={handleRegisterExport} />
      ) : (
        <Base64TextTab key={importSeq} defaultInput={importedText} onRegisterExport={handleRegisterExport} />
      )}
    </div>
  )
}
