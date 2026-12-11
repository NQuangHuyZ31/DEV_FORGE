import React from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Tag } from 'antd'
import { ClearOutlined, FileTextOutlined } from '@ant-design/icons'
import { ToolHeader } from '@/components/common/ToolHeader'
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
  const sectionLabel = SECTION_LABELS[pathname] ?? 'Format & Tree'

  return (
    <div className="tool-container">
      <ToolHeader
        title="JSON Formatter & Suite"
        description="Format, repair, query with JSONPath, convert YAML/XML/CSV, generate TS/Zod/PHP DTOs, validate schemas, and diff JSON."
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            <Button icon={<FileTextOutlined />} onClick={jf.handleLoadSample}>
              Load Sample
            </Button>
            <Button icon={<ClearOutlined />} onClick={jf.handleClear} danger>
              Clear
            </Button>
          </>
        }
      />

      {pathname === '/json-formatter/query' ? (
        <JsonQueryPanel currentInput={jf.input} />
      ) : pathname === '/json-formatter/convert' ? (
        <JsonConvertPanel currentInput={jf.input} />
      ) : pathname === '/json-formatter/schema' ? (
        <JsonSchemaPanel currentInput={jf.input} />
      ) : pathname === '/json-formatter/diff' ? (
        <JsonDiffPanel currentInput={jf.input} />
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
          onImportFile={jf.handleImportFile}
          onExportFile={jf.handleExportFile}
        />
      )}
    </div>
  )
}
