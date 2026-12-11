import React from 'react'
import { Button, Tabs } from 'antd'
import { ApartmentOutlined, ClearOutlined, DiffOutlined, FileTextOutlined } from '@ant-design/icons'
import { ToolHeader } from '@/components/common/ToolHeader'
import { FormatterWorkspace } from './components/FormatterWorkspace'
import { JsonDiffPanel } from './components/JsonDiffPanel'
import { useJsonFormatter } from './hooks/useJsonFormatter'

export const JsonFormatterTool: React.FC = () => {
  const jf = useJsonFormatter()

  return (
    <div className="tool-container">
      <ToolHeader
        title="JSON Formatter & Validator"
        description="Inspect, validate syntax, explore tree paths, compare JSON, and beautify with zero server roundtrips."
        extra={
          <>
            <Button icon={<FileTextOutlined />} onClick={jf.handleLoadSample}>
              Load Sample
            </Button>
            <Button icon={<ClearOutlined />} onClick={jf.handleClear} danger>
              Clear
            </Button>
          </>
        }
      />

      <Tabs
        defaultActiveKey="formatter"
        items={[
          {
            key: 'formatter',
            label: (
              <span>
                <ApartmentOutlined /> Format &amp; Tree
              </span>
            ),
            children: (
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
                onImportFile={jf.handleImportFile}
                onExportFile={jf.handleExportFile}
              />
            ),
          },
          {
            key: 'diff',
            label: (
              <span>
                <DiffOutlined /> Compare / Diff
              </span>
            ),
            children: <JsonDiffPanel currentInput={jf.input} />,
          },
        ]}
      />
    </div>
  )
}
