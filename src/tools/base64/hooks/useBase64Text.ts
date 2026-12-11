import { useState } from 'react'
import {
  encodeBase64Utf8,
  decodeBase64Utf8,
  type Base64Variant,
  type Base64LineWrap,
} from '@/tools/base64/utils/base64'

export type DirectionMode = 'encode' | 'decode'

export function useBase64Text(defaultInput: string) {
  const [mode, setMode] = useState<DirectionMode>('encode')
  const [input, setInput] = useState<string>(defaultInput)
  const [output, setOutput] = useState<string>(() => encodeBase64Utf8(defaultInput).result)
  const [variant, setVariant] = useState<Base64Variant>('standard')
  const [padding, setPadding] = useState<boolean>(true)
  const [lineWrap, setLineWrap] = useState<Base64LineWrap>(0)
  const [error, setError] = useState<string | null>(null)

  const handleProcess = (
    currentMode = mode,
    currentInput = input,
    currentVariant = variant,
    currentPadding = padding,
    currentWrap = lineWrap
  ) => {
    if (!currentInput) {
      setOutput('')
      setError(null)
      return
    }

    if (currentMode === 'encode') {
      const res = encodeBase64Utf8(currentInput, {
        variant: currentVariant,
        padding: currentPadding,
        lineWrap: currentWrap,
      })
      if (res.success) {
        setOutput(res.result)
        setError(null)
      } else {
        setError(res.error || 'Failed to encode')
      }
    } else {
      const res = decodeBase64Utf8(currentInput, { variant: 'auto' })
      if (res.success) {
        setOutput(res.result)
        setError(null)
      } else {
        setError(res.error || 'Failed to decode')
      }
    }
  }

  const handleModeChange = (nextMode: DirectionMode) => {
    setMode(nextMode)
    handleProcess(nextMode, input, variant, padding, lineWrap)
  }

  const handleVariantChange = (nextVariant: Base64Variant) => {
    setVariant(nextVariant)
    handleProcess(mode, input, nextVariant, padding, lineWrap)
  }

  const handlePaddingChange = (nextPadding: boolean) => {
    setPadding(nextPadding)
    handleProcess(mode, input, variant, nextPadding, lineWrap)
  }

  const handleLineWrapChange = (nextWrap: Base64LineWrap) => {
    setLineWrap(nextWrap)
    handleProcess(mode, input, variant, padding, nextWrap)
  }

  const handleInputChange = (nextInput: string) => {
    setInput(nextInput)
    handleProcess(mode, nextInput, variant, padding, lineWrap)
  }

  const handleSwap = () => {
    if (output && !error) {
      const nextMode = mode === 'encode' ? 'decode' : 'encode'
      setMode(nextMode)
      setInput(output)
      handleProcess(nextMode, output, variant, padding, lineWrap)
    }
  }

  return {
    mode,
    input,
    output,
    variant,
    padding,
    lineWrap,
    error,
    handleModeChange,
    handleVariantChange,
    handlePaddingChange,
    handleLineWrapChange,
    handleInputChange,
    handleSwap,
  }
}
