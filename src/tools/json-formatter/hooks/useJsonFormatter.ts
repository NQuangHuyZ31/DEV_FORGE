import { useState } from 'react'
import { formatJson, validateJson, type IndentOption } from '@/utils/json'
import { SAMPLE_JSON } from '../configs/sampleJson'

export interface JsonErrorInfo {
  message: string
  line?: number
  column?: number
}

export function useJsonFormatter() {
  const [input, setInput] = useState<string>(SAMPLE_JSON)
  const [output, setOutput] = useState<string>('')
  const [indent, setIndent] = useState<IndentOption>(2)
  const [errorInfo, setErrorInfo] = useState<JsonErrorInfo | null>(null)
  const [isValid, setIsValid] = useState<boolean | null>(null)

  const handleFormat = (overrideIndent?: IndentOption) => {
    const selectedIndent = overrideIndent ?? indent
    const res = formatJson(input, selectedIndent)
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
    if (input) handleFormat(nextIndent)
  }

  const handleLoadSample = () => {
    setInput(SAMPLE_JSON)
    const res = formatJson(SAMPLE_JSON, indent)
    setOutput(res.result)
    setErrorInfo(null)
    setIsValid(true)
  }

  const handleClear = () => {
    setInput('')
    setOutput('')
    setErrorInfo(null)
    setIsValid(null)
  }

  return {
    input,
    setInput,
    output,
    indent,
    errorInfo,
    isValid,
    handleFormat,
    handleValidate,
    handleIndentChange,
    handleLoadSample,
    handleClear,
  }
}
