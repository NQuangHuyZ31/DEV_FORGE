import { useEffect, useRef, useState } from 'react'
import { formatJson, validateJson, type IndentOption } from '@/tools/json-formatter/utils/json'
import { SAMPLE_JSON } from '../configs/sampleJson'
import { downloadTextFile, readJsonFile } from '../utils/jsonFile'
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
    if (res.success) {
      setOutput(res.result)
      setErrorInfo(null)
      setIsValid(true)
    } else {
      setOutput(res.result)
      setErrorInfo({ message: res.error || 'Syntax Error', line: res.line, column: res.column })
      setIsValid(false)
    }
  }

  const handleInputChange = (nextInput: string) => {
    setInput(nextInput)
    clearDebounce()
    if (!autoFormat) return
    if (!nextInput.trim()) {
      setOutput('')
      setErrorInfo(null)
      setIsValid(null)
      return
    }
    debounceRef.current = window.setTimeout(() => applyFormatResult(nextInput, indent), 250)
  }

  const handleAutoFormatChange = (enabled: boolean) => {
    setAutoFormat(enabled)
    clearDebounce()
    if (enabled && input.trim()) applyFormatResult(input, indent)
  }

  const handleFormat = (overrideIndent?: IndentOption) => applyFormatResult(input, overrideIndent ?? indent)

  const handleValidate = () => {
    const res = validateJson(input)
    if (res.isValid) {
      setIsValid(true)
      setErrorInfo(null)
    } else {
      setIsValid(false)
      setErrorInfo({ message: res.error || 'Invalid JSON syntax', line: res.line, column: res.column })
    }
  }

  const handleRepair = () => {
    const res = repairJsonText(input, indent)
    if (res.success) {
      setInput(res.result)
      setOutput(res.result)
      setErrorInfo(null)
      setIsValid(true)
    } else {
      setErrorInfo({ message: res.error || 'Could not repair JSON' })
      setIsValid(false)
    }
  }

  const handleSortKeys = (direction: SortDirection) => {
    const res = sortJsonKeys(input, direction, indent)
    if (res.success) {
      setOutput(res.result)
      setErrorInfo(null)
      setIsValid(true)
    } else {
      setErrorInfo({ message: res.error || 'Cannot sort invalid JSON' })
      setIsValid(false)
    }
  }

  const handleEscape = () => {
    const res = escapeJsonString(output || input)
    if (res.success) {
      setOutput(res.result)
      setErrorInfo(null)
    } else {
      setErrorInfo({ message: res.error || 'Cannot escape input' })
    }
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

  const handleIndentChange = (nextIndent: IndentOption) => {
    setIndent(nextIndent)
    if (input) applyFormatResult(input, nextIndent)
  }

  const handleLoadSample = () => {
    setInput(SAMPLE_JSON)
    applyFormatResult(SAMPLE_JSON, indent)
  }

  const handleClear = () => {
    setInput('')
    setOutput('')
    setErrorInfo(null)
    setIsValid(null)
    setClearSeq((seq) => seq + 1)
  }

  const handleImportFile = async (file: File) => {
    try {
      const content = await readJsonFile(file)
      setInput(content)
      setImportSeq((seq) => seq + 1)
      applyFormatResult(content, indent)
    } catch (err: unknown) {
      setErrorInfo({ message: err instanceof Error ? err.message : 'Failed to read JSON file' })
      setIsValid(false)
    }
  }

  const handleExportFile = (customContent?: string, filename = 'formatted.json') => {
    const content = customContent ?? (output || input)
    if (content.trim()) downloadTextFile(content, filename, 'text/plain;charset=utf-8')
  }

  return {
    input,
    importSeq,
    clearSeq,
    handleInputChange,
    output,
    indent,
    autoFormat,
    handleAutoFormatChange,
    viewMode,
    setViewMode,
    errorInfo,
    isValid,
    handleFormat,
    handleValidate,
    handleRepair,
    handleSortKeys,
    handleEscape,
    handleUnescape,
    handleIndentChange,
    handleLoadSample,
    handleClear,
    handleImportFile,
    handleExportFile,
  }
}
