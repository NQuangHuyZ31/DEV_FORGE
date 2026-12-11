import { useEffect, useRef, useState } from 'react'
import { formatJson, validateJson, type IndentOption } from '@/utils/json'
import { SAMPLE_JSON } from '../configs/sampleJson'
import { downloadJsonFile, readJsonFile } from '../utils/jsonFile'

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
      setErrorInfo({
        message: res.error || 'Syntax Error',
        line: res.line,
        column: res.column,
      })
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

    debounceRef.current = window.setTimeout(() => {
      applyFormatResult(nextInput, indent)
    }, 250)
  }

  const handleAutoFormatChange = (enabled: boolean) => {
    setAutoFormat(enabled)
    clearDebounce()
    if (enabled && input.trim()) {
      applyFormatResult(input, indent)
    }
  }

  const handleFormat = (overrideIndent?: IndentOption) => {
    applyFormatResult(input, overrideIndent ?? indent)
  }

  const handleValidate = () => {
    const res = validateJson(input)
    if (res.isValid) {
      setIsValid(true)
      setErrorInfo(null)
    } else {
      setIsValid(false)
      setErrorInfo({
        message: res.error || 'Invalid JSON syntax',
        line: res.line,
        column: res.column,
      })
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
  }

  const handleImportFile = async (file: File) => {
    try {
      const content = await readJsonFile(file)
      setInput(content)
      applyFormatResult(content, indent)
    } catch (err: unknown) {
      setErrorInfo({
        message: err instanceof Error ? err.message : 'Failed to read JSON file',
      })
      setIsValid(false)
    }
  }

  const handleExportFile = () => {
    const content = output || input
    if (!content.trim()) return
    downloadJsonFile(content, 'formatted.json')
  }

  return {
    input,
    setInput,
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
    handleIndentChange,
    handleLoadSample,
    handleClear,
    handleImportFile,
    handleExportFile,
  }
}
