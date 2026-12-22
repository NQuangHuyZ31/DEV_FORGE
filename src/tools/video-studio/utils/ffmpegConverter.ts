import type { FFmpeg } from '@ffmpeg/ffmpeg'

export type FfmpegTargetFormat = 'mp3' | 'mp4'

const FFMPEG_CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm'

let cachedInstance: FFmpeg | null = null

async function getFFmpeg(onProgress?: (pct: number) => void): Promise<FFmpeg> {
  if (cachedInstance && cachedInstance.loaded) return cachedInstance

  const [{ FFmpeg: FFmpegClass }, { toBlobURL }] = await Promise.all([
    import('@ffmpeg/ffmpeg'),
    import('@ffmpeg/util'),
  ])

  const ffmpeg = new FFmpegClass()
  ffmpeg.on('progress', ({ progress }) => {
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)))
    onProgress?.(pct)
  })

  await ffmpeg.load({
    coreURL: await toBlobURL(`${FFMPEG_CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${FFMPEG_CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
  })

  cachedInstance = ffmpeg
  return ffmpeg
}

export async function convertWithFFmpeg(
  file: File,
  format: FfmpegTargetFormat,
  startSec: number,
  endSec: number,
  onProgress?: (pct: number) => void,
  onStatus?: (msg: string) => void,
): Promise<{ blob: Blob; mimeType: string; extension: FfmpegTargetFormat }> {
  onStatus?.('loading_core')
  const ffmpeg = await getFFmpeg(onProgress)
  const { fetchFile } = await import('@ffmpeg/util')

  const inputExt = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4'
  const inputName = `input.${inputExt}`
  const outputName = `output.${format}`

  onStatus?.('converting')
  await ffmpeg.writeFile(inputName, await fetchFile(file))

  const duration = Math.max(0.5, endSec - startSec)
  const args =
    format === 'mp3'
      ? ['-ss', startSec.toFixed(2), '-i', inputName, '-t', duration.toFixed(2), '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', outputName]
      : ['-ss', startSec.toFixed(2), '-i', inputName, '-t', duration.toFixed(2), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-c:a', 'aac', '-movflags', '+faststart', outputName]

  try {
    await ffmpeg.exec(args)
    const raw = await ffmpeg.readFile(outputName)
    const bytes = raw instanceof Uint8Array ? new Uint8Array(raw) : new TextEncoder().encode(raw)
    const mimeType = format === 'mp3' ? 'audio/mpeg' : 'video/mp4'
    return { blob: new Blob([bytes], { type: mimeType }), mimeType, extension: format }
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {})
    await ffmpeg.deleteFile(outputName).catch(() => {})
  }
}
