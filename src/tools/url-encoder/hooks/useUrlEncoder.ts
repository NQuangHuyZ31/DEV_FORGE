import { useState } from 'react'
import { encodeUrl, decodeUrl, type UrlEncodeMode } from '@/tools/url-encoder/utils/url'

export type UrlActionType = 'encode' | 'decode'

const DEFAULT_INPUT =
  'https://api.devforge.dev/search?q=lập trình viên&category=công cụ&lang=vi 🇻🇳'

export function useUrlEncoder() {
  const [action, setAction] = useState<UrlActionType>('encode')
  const [mode, setMode] = useState<UrlEncodeMode>('component')
  const [input, setInput] = useState<string>(DEFAULT_INPUT)
  const [output, setOutput] = useState<string>(() => encodeUrl(DEFAULT_INPUT, 'component').result)
  const [error, setError] = useState<string | null>(null)

  const handleProcess = (
    currentAction: UrlActionType = action,
    currentMode: UrlEncodeMode = mode,
    currentText: string = input
  ) => {
    if (!currentText) {
      setOutput('')
      setError(null)
      return
    }

    if (currentAction === 'encode') {
      const res = encodeUrl(currentText, currentMode)
      if (res.success) {
        setOutput(res.result)
        setError(null)
      } else {
        setError(res.error || 'Failed to encode URL')
      }
    } else {
      const res = decodeUrl(currentText, currentMode)
      if (res.success) {
        setOutput(res.result)
        setError(null)
      } else {
        setError(res.error || 'Failed to decode URL')
      }
    }
  }

  const handleActionChange = (newAction: UrlActionType) => {
    setAction(newAction)
    if (output && !error) {
      setInput(output)
      handleProcess(newAction, mode, output)
    } else {
      handleProcess(newAction, mode, input)
    }
  }

  const handleModeChange = (newMode: UrlEncodeMode) => {
    setMode(newMode)
    handleProcess(action, newMode, input)
  }

  const handleInputChange = (val: string) => {
    setInput(val)
    handleProcess(action, mode, val)
  }

  const handleClear = () => {
    setInput('')
    setOutput('')
    setError(null)
  }

  return {
    action,
    mode,
    input,
    output,
    error,
    handleActionChange,
    handleModeChange,
    handleInputChange,
    handleClear,
  }
}
