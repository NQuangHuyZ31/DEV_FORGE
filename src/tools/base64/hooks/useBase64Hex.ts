import { useState } from 'react'
import { hexToBase64, base64ToHex } from '@/tools/base64/utils/base64'

export type HexDirectionMode = 'encode' | 'decode'

export function useBase64Hex(defaultHex: string) {
  const [mode, setMode] = useState<HexDirectionMode>('encode')
  const [input, setInput] = useState<string>(defaultHex)
  const [output, setOutput] = useState<string>(() => hexToBase64(defaultHex).result)
  const [spaceDelimited, setSpaceDelimited] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const handleProcess = (
    currentMode = mode,
    currentInput = input,
    currentSpaces = spaceDelimited
  ) => {
    if (!currentInput) {
      setOutput('')
      setError(null)
      return
    }

    if (currentMode === 'encode') {
      const res = hexToBase64(currentInput, { variant: 'standard', padding: true })
      if (res.success) {
        setOutput(res.result)
        setError(null)
      } else {
        setError(res.error || 'Failed to convert Hex to Base64')
      }
    } else {
      const res = base64ToHex(currentInput, currentSpaces)
      if (res.success) {
        setOutput(res.result)
        setError(null)
      } else {
        setError(res.error || 'Failed to convert Base64 to Hex')
      }
    }
  }

  const handleModeChange = (nextMode: HexDirectionMode) => {
    setMode(nextMode)
    handleProcess(nextMode, input, spaceDelimited)
  }

  const handleSpaceDelimitedChange = (nextSpaces: boolean) => {
    setSpaceDelimited(nextSpaces)
    handleProcess(mode, input, nextSpaces)
  }

  const handleInputChange = (nextInput: string) => {
    setInput(nextInput)
    handleProcess(mode, nextInput, spaceDelimited)
  }

  const handleSwap = () => {
    if (output && !error) {
      const nextMode = mode === 'encode' ? 'decode' : 'encode'
      setMode(nextMode)
      setInput(output)
      handleProcess(nextMode, output, spaceDelimited)
    }
  }

  return {
    mode,
    input,
    output,
    spaceDelimited,
    error,
    handleModeChange,
    handleSpaceDelimitedChange,
    handleInputChange,
    handleSwap,
  }
}
