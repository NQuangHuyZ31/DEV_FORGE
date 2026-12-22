import { useCallback, useEffect, useState } from 'react'
import type { VideoMetadata } from '../types/video'

export function useVideoSource() {
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [meta, setMeta] = useState<VideoMetadata | null>(null)

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])

  const loadFile = useCallback((nextFile: File) => {
    setFile(nextFile)
    const nextUrl = URL.createObjectURL(nextFile)
    setUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return nextUrl
    })
    setMeta({
      name: nextFile.name,
      size: nextFile.size,
      type: nextFile.type || 'video/mp4',
      width: 0,
      height: 0,
      duration: 0,
    })
  }, [])

  const updateMetaFromElement = useCallback((video: HTMLVideoElement) => {
    setMeta((prev) =>
      prev
        ? {
            ...prev,
            width: video.videoWidth || prev.width,
            height: video.videoHeight || prev.height,
            duration: Number.isFinite(video.duration) ? video.duration : prev.duration,
          }
        : null,
    )
  }, [])

  const clear = useCallback(() => {
    setUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setFile(null)
    setMeta(null)
  }, [])

  return { file, url, meta, loadFile, updateMetaFromElement, clear }
}
