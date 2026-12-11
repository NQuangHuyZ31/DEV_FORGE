import { useState } from 'react'
import { Base64 } from 'js-base64'
import { extractCleanBase64, detectMimeTypeFromBytes } from '@/utils/base64'

function decodeBase64ToBytes(cleanBase64: string): Uint8Array {
  return Base64.toUint8Array(cleanBase64)
}

export function useBase64File() {
  const [fileDataUrl, setFileDataUrl] = useState<string>('')
  const [fileName, setFileName] = useState<string>('')
  const [fileMime, setFileMime] = useState<string>('')
  const [fileSize, setFileSize] = useState<number>(0)
  const [fileDecodeInput, setFileDecodeInput] = useState<string>('')
  const [fileError, setFileError] = useState<string | null>(null)

  const handleFileUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      setFileDataUrl(e.target?.result as string)
      setFileName(file.name)
      setFileMime(file.type || 'application/octet-stream')
      setFileSize(file.size)
      setFileError(null)
    }
    reader.onerror = () => {
      setFileError('Failed to read file')
    }
    reader.readAsDataURL(file)
    return false
  }

  const cleanFileBase64 = fileDataUrl ? extractCleanBase64(fileDataUrl).clean : ''

  const handleDownloadDecoded = () => {
    if (!fileDecodeInput) return
    const { clean, dataUrlMime } = extractCleanBase64(fileDecodeInput)
    try {
      const bytes = decodeBase64ToBytes(clean)
      const mime = dataUrlMime || detectMimeTypeFromBytes(bytes) || 'application/octet-stream'
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const extension = mime.split('/')[1]?.replace('+xml', '') || 'bin'
      a.download = `decoded-${Date.now()}.${extension}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err: unknown) {
      setFileError(err instanceof Error ? err.message : 'Failed to download binary file')
    }
  }

  const getDecodedPreviewUrl = (): string | null => {
    if (!fileDecodeInput) return null
    const { clean, dataUrlMime } = extractCleanBase64(fileDecodeInput)
    try {
      const bytes = decodeBase64ToBytes(clean)
      const mime = dataUrlMime || detectMimeTypeFromBytes(bytes) || 'image/png'
      return mime.startsWith('image/') ? `data:${mime};base64,${clean}` : null
    } catch {
      return null
    }
  }

  const handleDecodeInputChange = (value: string) => {
    setFileDecodeInput(value)
    setFileError(null)
  }

  return {
    fileDataUrl,
    fileName,
    fileMime,
    fileSize,
    fileDecodeInput,
    fileError,
    cleanFileBase64,
    imagePreviewUrl: getDecodedPreviewUrl(),
    handleFileUpload,
    handleDownloadDecoded,
    handleDecodeInputChange,
  }
}
