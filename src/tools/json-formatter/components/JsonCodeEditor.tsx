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

const isDarkHex = (hexColor: string): boolean => {
  const hex = hexColor.replace('#', '')
  if (hex.length !== 6) return false
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 < 128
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
  const isDark = isDarkHex(token.colorBgContainer)

  const extensions = useMemo(() => {
    const editorTheme = EditorView.theme(
      {
        '&, &.cm-editor': {
          backgroundColor: token.colorBgContainer,
          color: token.colorText,
          fontSize: '13px',
          fontFamily: token.fontFamilyCode,
        },
        '.cm-scroller': {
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
      },
      { dark: isDark }
    )

    const base = [json(), editorTheme, EditorView.lineWrapping]
    if (enableJsonLint && !readOnly) {
      base.push(lintGutter(), linter(jsonParseLinter()))
    }
    return base
  }, [enableJsonLint, isDark, readOnly, token])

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
        theme={isDark ? 'dark' : 'light'}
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
