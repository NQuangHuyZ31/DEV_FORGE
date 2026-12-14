import { useState } from 'react'
import { DEFAULT_URL_INPUT } from '@/tools/url-encoder/configs/urlPresets'
import { decodeUrl, encodeUrl, processUrlBatch, type UrlEncodeMode } from '@/tools/url-encoder/utils/url'

export type UrlActionType = 'encode' | 'decode'

export function useUrlEncoder() {
  const [action, setAction] = useState<UrlActionType>('encode')
  const [mode, setMode] = useState<UrlEncodeMode>('component')
  const [spaceAsPlus, setSpaceAsPlus] = useState<boolean>(false)
  const [batchMode, setBatchMode] = useState<boolean>(false)
  const [input, setInput] = useState<string>(DEFAULT_URL_INPUT)
  const [output, setOutput] = useState<string>(() => encodeUrl(DEFAULT_URL_INPUT, 'component').result)
  const [error, setError] = useState<string | null>(null)

  const handleProcess = (
    currentAction: UrlActionType = action,
    currentMode: UrlEncodeMode = mode,
    currentText: string = input,
    currentPlus: boolean = spaceAsPlus,
    currentBatch: boolean = batchMode,
  ) => {
    if (!currentText) {
      setOutput('')
      setError(null)
      return
    }

    const opts = { mode: currentMode, spaceAsPlus: currentPlus }
    const res = currentBatch
      ? processUrlBatch(currentText, currentAction, opts)
      : currentAction === 'encode'
        ? encodeUrl(currentText, opts)
        : decodeUrl(currentText, opts)

    if (res.success) {
      setOutput(res.result)
      setError(null)
    } else {
      setError(res.error || 'Failed to process URL')
    }
  }

  const handleActionChange = (newAction: UrlActionType) => {
    setAction(newAction)
    if (output && !error) {
      setInput(output)
      handleProcess(newAction, mode, output, spaceAsPlus, batchMode)
    } else {
      handleProcess(newAction, mode, input, spaceAsPlus, batchMode)
    }
  }

  const handleModeChange = (newMode: UrlEncodeMode) => {
    setMode(newMode)
    handleProcess(action, newMode, input, spaceAsPlus, batchMode)
  }

  const handleSpaceAsPlusChange = (checked: boolean) => {
    setSpaceAsPlus(checked)
    handleProcess(action, mode, input, checked, batchMode)
  }

  const handleBatchModeChange = (checked: boolean) => {
    setBatchMode(checked)
    handleProcess(action, mode, input, spaceAsPlus, checked)
  }

  const handleInputChange = (val: string) => {
    setInput(val)
    handleProcess(action, mode, val, spaceAsPlus, batchMode)
  }

  const handleClear = () => {
    setInput('')
    setOutput('')
    setError(null)
  }

  return {
    action,
    mode,
    spaceAsPlus,
    batchMode,
    input,
    output,
    error,
    handleActionChange,
    handleModeChange,
    handleSpaceAsPlusChange,
    handleBatchModeChange,
    handleInputChange,
    handleClear,
  }
}
