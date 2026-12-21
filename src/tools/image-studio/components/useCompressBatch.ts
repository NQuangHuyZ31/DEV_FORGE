import { useEffect, useState } from 'react'
import { message } from 'antd'
import { IDLE_PROCESS_STATE } from '../configs/imagePresets'
import type { CompressedResult, ImageOutputFormat } from '../types/imageStudio'
import { compressAndResizeImage, loadImageElement, replaceFileExt } from '../utils/canvasProcessor'
import type { ImageProcessState } from './ImageProcessBar'

export type CompressResultItem = CompressedResult & { origUrl: string; keptOriginal?: boolean }

export interface CompressBatchOptions {
  sourceFiles: File[]
  format: ImageOutputFormat
  quality: number
  targetWidth: number
  targetHeight: number
  lockRatio: boolean
  keepSmaller: boolean
}

export function useCompressBatch({
  sourceFiles,
  format,
  quality,
  targetWidth,
  targetHeight,
  lockRatio,
  keepSmaller,
}: CompressBatchOptions) {
  const [results, setResults] = useState<CompressResultItem[]>([])
  const [processState, setProcessState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)

  useEffect(() => {
    if (sourceFiles.length === 0) return
    let active = true
    const timer = window.setTimeout(() => {
      setProcessState({ active: true, percent: 10, stage: `Processing 1/${sourceFiles.length}...` })
      void (async () => {
        try {
          const next: CompressResultItem[] = []
          for (let i = 0; i < sourceFiles.length; i++) {
            const file = sourceFiles[i]
            if (active) {
              setProcessState({
                active: true,
                percent: Math.max(10, Math.round((i / sourceFiles.length) * 90)),
                stage: `Processing ${i + 1}/${sourceFiles.length}: ${file.name}`,
              })
            }
            const origUrl = URL.createObjectURL(file)
            const img = await loadImageElement(origUrl)
            const w = targetWidth > 0 ? targetWidth : img.naturalWidth
            const h = lockRatio
              ? Math.round((img.naturalHeight * w) / Math.max(1, img.naturalWidth))
              : (targetHeight > 0 ? targetHeight : img.naturalHeight)
            const out = await compressAndResizeImage(origUrl, { format, quality, width: w, height: h })
            const sameFormat = file.type === format && targetWidth === 0 && (lockRatio || targetHeight === 0)
            const useOrig = keepSmaller && sameFormat && out.blob.size >= file.size
            const finalBlob = useOrig ? file : out.blob
            next.push({
              id: `${file.name}-${file.lastModified}-${i}`,
              name: useOrig ? file.name : replaceFileExt(file.name, format),
              originalSize: file.size,
              outputSize: finalBlob.size,
              width: useOrig ? img.naturalWidth : out.width,
              height: useOrig ? img.naturalHeight : out.height,
              blob: finalBlob,
              previewUrl: URL.createObjectURL(finalBlob),
              origUrl,
              keptOriginal: useOrig,
            })
          }
          if (active) setResults(next)
        } catch (err) {
          if (active) message.error(err instanceof Error ? err.message : 'Failed to process image')
        } finally {
          if (active) setProcessState(IDLE_PROCESS_STATE)
        }
      })()
    }, 180)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [sourceFiles, format, quality, targetWidth, targetHeight, lockRatio, keepSmaller])

  useEffect(() => () => {
    results.forEach((r) => {
      URL.revokeObjectURL(r.origUrl)
      URL.revokeObjectURL(r.previewUrl)
    })
  }, [results])

  return { results, processState }
}
