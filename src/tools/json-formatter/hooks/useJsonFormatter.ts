import { useEffect, useRef, useState } from 'react'
import { downloadBlob, readTextFile } from '@/core/utils/file'
import { formatJson, validateJson, type IndentOption } from '@/core/utils/json'
import { SAMPLE_JSON } from '../configs/sampleJson'
import {
  escapeJsonString,
  repairJsonText,
  sortJsonKeys,
  unescapeJsonString,
  type SortDirection,
} from '../utils/jsonTransform'

export interface JsonErrorInfo {
  message: string
  line?: number
  column?: number
}

export type FormatterViewMode = 'code' | 'tree'

export function useJsonFormatter() {
  const [input, setInput] = useState<string>(SAMPLE_JSON)
  const [output, setOutput] = useState<string>(() => formatJson(SAMPLE_JSON, 2).result)
  const [indent, setIndent] = useState<IndentOption>(2)
  const [autoFormat, setAutoFormat] = useState<boolean>(false)
  const [viewMode, setViewMode] = useState<FormatterViewMode>('code')
  const [errorInfo, setErrorInfo] = useState<JsonErrorInfo | null>(null)
  const [isValid, setIsValid] = useState<boolean | null>(null)
  const [importSeq, setImportSeq] = useState<number>(0)
  const [clearSeq, setClearSeq] = useState<number>(0)
  const debounceRef = useRef<number | null>(null)

  const clearDebounce = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
  }

  useEffect(() => clearDebounce, [])

  const applyFormatResult = (raw: string, selectedIndent: IndentOption) => {
    const res = formatJson(raw, selectedIndent)
    setOutput(res.result)
    setIsValid(res.success)
    setErrorInfo(res.success ? null : { message: res.error || 'Syntax Error', line: res.line, column: res.column })
  }

  const applyTransform = (
    res: { success: boolean; result: string; error?: string },
    fallbackErr: string,
    opts?: { syncInput?: boolean; markValid?: boolean },
  ) => {
    if (!res.success) {
      setErrorInfo({ message: res.error || fallbackErr })
      if (opts?.markValid) setIsValid(false)
      return
    }
    if (opts?.syncInput) setInput(res.result)
    setOutput(res.result)
    setErrorInfo(null)
    if (opts?.markValid) setIsValid(true)
  }

  const handleInputChange = (nextInput: string) => {
    setInput(nextInput)
    clearDebounce()
    if (!autoFormat) return
    if (!nextInput.trim()) {
      setOutput(''); setErrorInfo(null); setIsValid(null)
      return
    }
    debounceRef.current = window.setTimeout(() => applyFormatResult(nextInput, indent), 250)
  }

  const handleAutoFormatChange = (enabled: boolean) => {
    setAutoFormat(enabled)
    clearDebounce()
    if (enabled && input.trim()) applyFormatResult(input, indent)
  }

  const handleValidate = () => {
    const res = validateJson(input)
    setIsValid(res.isValid)
    setErrorInfo(res.isValid ? null : { message: res.error || 'Invalid JSON syntax', line: res.line, column: res.column })
  }

  const handleUnescape = () => {
    const res = unescapeJsonString(input)
    if (res.success) {
      setInput(res.result)
      applyFormatResult(res.result, indent)
    } else {
      setErrorInfo({ message: res.error || 'Cannot unescape input' })
    }
  }

  const handleImportFile = async (file: File) => {
    try {
      const content = await readTextFile(file)
      setInput(content)
      setImportSeq((seq) => seq + 1)
      applyFormatResult(content, indent)
    } catch (err: unknown) {
      setErrorInfo({ message: err instanceof Error ? err.message : 'Failed to read JSON file' })
      setIsValid(false)
    }
  }

  return {
    input,
    importSeq,
    clearSeq,
    output,
    indent,
    autoFormat,
    viewMode,
    errorInfo,
    isValid,
    setViewMode,
    handleInputChange,
    handleAutoFormatChange,
    handleFormat: (overrideIndent?: IndentOption) => applyFormatResult(input, overrideIndent ?? indent),
    handleValidate,
    handleRepair: () => applyTransform(repairJsonText(input, indent), 'Could not repair JSON', { syncInput: true, markValid: true }),
    handleSortKeys: (dir: SortDirection) => applyTransform(sortJsonKeys(input, dir, indent), 'Cannot sort invalid JSON', { markValid: true }),
    handleEscape: () => applyTransform(escapeJsonString(output || input), 'Cannot escape input'),
    handleUnescape,
    handleIndentChange: (nextIndent: IndentOption) => { setIndent(nextIndent); if (input) applyFormatResult(input, nextIndent) },
    handleLoadSample: () => { setInput(SAMPLE_JSON); applyFormatResult(SAMPLE_JSON, indent) },
    handleClear: () => { setInput(''); setOutput(''); setErrorInfo(null); setIsValid(null); setClearSeq((s) => s + 1) },
    handleImportFile,
    handleExportFile: (customContent?: string, filename = 'formatted.json') => {
      const content = customContent ?? (output || input)
      if (content.trim()) downloadBlob(content, filename, 'text/plain;charset=utf-8')
    },
  }
}
