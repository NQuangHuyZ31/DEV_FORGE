import React, { useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { json, jsonParseLinter } from '@codemirror/lang-json'
import { linter, lintGutter } from '@codemirror/lint'
import { EditorView } from '@codemirror/view'
import { theme } from 'antd'

export interface JsonCodeEditorProps {
  value: string
  onChange?: (value: string) => void
  readOnly?: boolean
  enableJsonLint?: boolean
  height?: string
  placeholder?: string
}

export const JsonCodeEditor: React.FC<JsonCodeEditorProps> = ({
  value,
  onChange,
  readOnly = false,
  enableJsonLint = true,
  height = '360px',
  placeholder,
}) => {
  const { token } = theme.useToken()

  const extensions = useMemo(() => {
    const editorTheme = EditorView.theme({
      '&': {
        backgroundColor: token.colorBgContainer,
        color: token.colorText,
        fontSize: '13px',
        fontFamily: token.fontFamilyCode,
      },
      '.cm-gutters': {
        backgroundColor: token.colorFillTertiary,
        color: token.colorTextTertiary,
        borderRight: `1px solid ${token.colorBorderSecondary}`,
      },
      '.cm-activeLine': {
        backgroundColor: token.colorFillQuaternary,
      },
      '.cm-activeLineGutter': {
        backgroundColor: token.colorFillSecondary,
      },
      '&.cm-focused .cm-cursor': {
        borderLeftColor: token.colorPrimary,
      },
    })

    const base = [json(), editorTheme, EditorView.lineWrapping]
    if (enableJsonLint && !readOnly) {
      base.push(lintGutter(), linter(jsonParseLinter()))
    }
    return base
  }, [enableJsonLint, readOnly, token])

  return (
    <div
      style={{
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: token.borderRadiusSM,
        overflow: 'hidden',
      }}
    >
      <CodeMirror
        value={value}
        height={height}
        readOnly={readOnly}
        editable={!readOnly}
        placeholder={placeholder}
        extensions={extensions}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: !readOnly,
          bracketMatching: true,
          closeBrackets: !readOnly,
        }}
      />
    </div>
  )
}
