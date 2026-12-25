import React, { useEffect, useMemo, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import type { Extension } from '@codemirror/state'
import { linter, lintGutter } from '@codemirror/lint'
import { EditorView } from '@codemirror/view'
import { theme } from 'antd'
import { useTranslation } from 'react-i18next'

export interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  readOnly?: boolean
  language?: 'json' | 'markdown' | 'sql' | 'text'
  enableJsonLint?: boolean
  height?: string
  placeholder?: string
  ariaLabel?: string
}

const isDarkHex = (hexColor: string): boolean => {
  const hex = hexColor.replace('#', '')
  if (hex.length !== 6) return false
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 < 128
}

async function loadLangExtensions(
  language: 'json' | 'markdown' | 'sql' | 'text',
  enableJsonLint: boolean,
  readOnly: boolean,
): Promise<Extension[]> {
  if (language === 'json') {
    const { json, jsonParseLinter } = await import('@codemirror/lang-json')
    return enableJsonLint && !readOnly ? [json(), lintGutter(), linter(jsonParseLinter())] : [json()]
  }
  if (language === 'markdown') {
    const { markdown } = await import('@codemirror/lang-markdown')
    return [markdown()]
  }
  if (language === 'sql') {
    const { sql } = await import('@codemirror/lang-sql')
    return [sql()]
  }
  return []
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  readOnly = false,
  language = 'json',
  enableJsonLint = true,
  height = '360px',
  placeholder,
  ariaLabel,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const isDark = isDarkHex(token.colorBgContainer)
  const [langExts, setLangExts] = useState<Extension[]>([])

  useEffect(() => {
    let active = true
    void loadLangExtensions(language, enableJsonLint, readOnly).then((exts) => {
      if (active) setLangExts(exts)
    })
    return () => { active = false }
  }, [language, enableJsonLint, readOnly])

  const resolvedAriaLabel =
    ariaLabel ||
    placeholder ||
    (readOnly
      ? t('common.codeEditorReadOnly', { lang: language.toUpperCase(), defaultValue: `${language.toUpperCase()} read-only output` })
      : t('common.codeEditorInput', { lang: language.toUpperCase(), defaultValue: `${language.toUpperCase()} code editor` }))

  const extensions = useMemo(() => {
    const editorTheme = EditorView.theme(
      {
        '&, &.cm-editor': { backgroundColor: token.colorBgContainer, color: token.colorText, fontSize: '13px', fontFamily: token.fontFamilyCode },
        '.cm-scroller': { fontFamily: token.fontFamilyCode },
        '.cm-gutters': { backgroundColor: token.colorFillTertiary, color: token.colorTextTertiary, borderRight: `1px solid ${token.colorBorderSecondary}` },
        '.cm-activeLine': { backgroundColor: token.colorFillQuaternary },
        '.cm-activeLineGutter': { backgroundColor: token.colorFillSecondary },
        '&.cm-focused .cm-cursor': { borderLeftColor: token.colorPrimary },
      },
      { dark: isDark },
    )
    return [editorTheme, EditorView.lineWrapping, EditorView.contentAttributes.of({ 'aria-label': resolvedAriaLabel }), ...langExts]
  }, [isDark, langExts, resolvedAriaLabel, token])

  return (
    <div style={{ border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadiusSM, overflow: 'hidden' }}>
      <CodeMirror
        value={value} height={height} theme={isDark ? 'dark' : 'light'} readOnly={readOnly} editable={!readOnly}
        placeholder={placeholder} extensions={extensions} onChange={onChange}
        basicSetup={{ lineNumbers: true, foldGutter: language === 'json', highlightActiveLine: !readOnly, bracketMatching: true, closeBrackets: !readOnly }}
      />
    </div>
  )
}
