import React, { useCallback, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Tag } from 'antd'
import { ClearOutlined, DownloadOutlined, FileTextOutlined, UploadOutlined } from '@ant-design/icons'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { FormatterWorkspace } from './components/FormatterWorkspace'
import { JsonConvertPanel } from './components/JsonConvertPanel'
import { JsonDiffPanel } from './components/JsonDiffPanel'
import { JsonQueryPanel } from './components/JsonQueryPanel'
import { JsonSchemaPanel } from './components/JsonSchemaPanel'
import { useJsonFormatter } from './hooks/useJsonFormatter'

const SECTION_LABELS: Record<string, string> = {
  '/json-formatter': 'Format & Tree',
  '/json-formatter/query': 'JSONPath Query',
  '/json-formatter/convert': 'Convert & Codegen',
  '/json-formatter/schema': 'Schema Validator',
  '/json-formatter/diff': 'Compare / Diff',
}

export const JsonFormatterTool: React.FC = () => {
  const jf = useJsonFormatter()
  const { pathname } = useLocation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const exportGetterRef = useRef<(() => { content: string; filename: string }) | null>(null)
  const sectionLabel = SECTION_LABELS[pathname] ?? 'Format & Tree'
  const isDefaultView = !['/json-formatter/query', '/json-formatter/convert', '/json-formatter/schema', '/json-formatter/diff'].includes(pathname)

  const handleRegisterExport = useCallback((getter: () => { content: string; filename: string }) => {
    exportGetterRef.current = getter
  }, [])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await jf.handleImportFile(file)
      e.target.value = ''
    }
  }

  const handleExportClick = () => {
    if (!isDefaultView && exportGetterRef.current) {
      const { content, filename } = exportGetterRef.current()
      jf.handleExportFile(content, filename)
      return
    }
    jf.handleExportFile()
  }

  return (
    <div className="tool-container">
      <input
        ref={fileInputRef}
        type="file"
        accept={pathname === '/json-formatter/convert' ? '.json,.yaml,.yml,.xml,.csv,application/json,text/plain' : '.json,application/json'}
        style={{ display: 'none' }}
        onChange={handleFileChange}
        aria-label="Import file"
      />

      <ToolHeader
        title="JSON Formatter & Suite"
        description="Format, repair, query with JSONPath, convert YAML/XML/CSV, generate TS/Zod/PHP DTOs, validate schemas, and diff JSON."
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            <Button icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>Import</Button>
            <Button icon={<DownloadOutlined />} onClick={handleExportClick}>Export</Button>
            <Button icon={<FileTextOutlined />} onClick={jf.handleLoadSample}>Load Sample</Button>
            <Button icon={<ClearOutlined />} onClick={jf.handleClear} danger>Clear</Button>
          </>
        }
      />

      {pathname === '/json-formatter/query' ? (
        <JsonQueryPanel key={jf.importSeq} currentInput={jf.input} clearSeq={jf.clearSeq} onRegisterExport={handleRegisterExport} />
      ) : pathname === '/json-formatter/convert' ? (
        <JsonConvertPanel key={jf.importSeq} currentInput={jf.input} clearSeq={jf.clearSeq} onRegisterExport={handleRegisterExport} />
      ) : pathname === '/json-formatter/schema' ? (
        <JsonSchemaPanel key={jf.importSeq} currentInput={jf.input} clearSeq={jf.clearSeq} onRegisterExport={handleRegisterExport} />
      ) : pathname === '/json-formatter/diff' ? (
        <JsonDiffPanel currentInput={jf.input} importSeq={jf.importSeq} clearSeq={jf.clearSeq} onRegisterExport={handleRegisterExport} />
      ) : (
        <FormatterWorkspace
          input={jf.input}
          output={jf.output}
          indent={jf.indent}
          autoFormat={jf.autoFormat}
          viewMode={jf.viewMode}
          errorInfo={jf.errorInfo}
          isValid={jf.isValid}
          onInputChange={jf.handleInputChange}
          onUseFormattedAsInput={() => jf.handleInputChange(jf.output)}
          onIndentChange={jf.handleIndentChange}
          onAutoFormatChange={jf.handleAutoFormatChange}
          onViewModeChange={jf.setViewMode}
          onFormat={() => jf.handleFormat()}
          onValidate={jf.handleValidate}
          onRepair={jf.handleRepair}
          onSortKeys={jf.handleSortKeys}
          onEscape={jf.handleEscape}
          onUnescape={jf.handleUnescape}
        />
      )}
    </div>
  )
}
