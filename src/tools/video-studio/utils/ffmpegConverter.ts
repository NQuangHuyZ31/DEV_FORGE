import type { FFmpeg } from '@ffmpeg/ffmpeg'
import type { GifExportConfig } from '../types/video'

export type FfmpegTargetFormat = 'mp3' | 'mp4'
const FFMPEG_CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm'

let cachedInstance: FFmpeg | null = null
let activeProgressCb: ((pct: number) => void) | null = null

async function getFFmpeg(): Promise<FFmpeg> {
  if (cachedInstance && cachedInstance.loaded) return cachedInstance
  const [{ FFmpeg: FFmpegClass }, { toBlobURL }] = await Promise.all([import('@ffmpeg/ffmpeg'), import('@ffmpeg/util')])
  const ffmpeg = new FFmpegClass()
  ffmpeg.on('progress', ({ progress }) => activeProgressCb?.(Math.max(0, Math.min(100, Math.round(progress * 100)))))
  await ffmpeg.load({
    coreURL: await toBlobURL(`${FFMPEG_CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${FFMPEG_CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
  })
  cachedInstance = ffmpeg
  return ffmpeg
}

async function runFfmpegJob(
  file: File,
  outputExt: string,
  buildArgs: (inputName: string, outputName: string) => string[],
  onProgress?: (pct: number) => void,
  onStatus?: (msg: string) => void,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  if (signal?.aborted) throw new Error('Conversion canceled.')
  onStatus?.('loading_core')
  const ffmpeg = await getFFmpeg()
  if (signal?.aborted) throw new Error('Conversion canceled.')

  const { fetchFile } = await import('@ffmpeg/util')
  const inputExt = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4'
  const inputName = `input.${inputExt}`
  const outputName = `output.${outputExt}`

  const onAbort = () => {
    try { ffmpeg.terminate() } catch { /* ignore */ }
    if (cachedInstance === ffmpeg) cachedInstance = null
  }
  signal?.addEventListener('abort', onAbort, { once: true })
  activeProgressCb = onProgress ?? null
  onStatus?.('converting')
  await ffmpeg.writeFile(inputName, await fetchFile(file))

  try {
    await ffmpeg.exec(buildArgs(inputName, outputName), undefined, { signal })
    if (signal?.aborted) throw new Error('Conversion canceled.')
    const raw = await ffmpeg.readFile(outputName)
    return raw instanceof Uint8Array ? new Uint8Array(raw) : new TextEncoder().encode(raw)
  } finally {
    activeProgressCb = null
    signal?.removeEventListener('abort', onAbort)
    await ffmpeg.deleteFile(inputName).catch(() => {})
    await ffmpeg.deleteFile(outputName).catch(() => {})
  }
}

export async function convertWithFFmpeg(
  file: File, format: FfmpegTargetFormat, startSec: number, endSec: number,
  onProgress?: (pct: number) => void, onStatus?: (msg: string) => void, signal?: AbortSignal,
): Promise<{ blob: Blob; mimeType: string; extension: FfmpegTargetFormat }> {
  const dur = Math.max(0.5, endSec - startSec).toFixed(2)
  const bytes = await runFfmpegJob(
    file, format,
    (inp, out) => format === 'mp3'
      ? ['-ss', startSec.toFixed(2), '-i', inp, '-t', dur, '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', out]
      : ['-ss', startSec.toFixed(2), '-i', inp, '-t', dur, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-c:a', 'aac', '-movflags', '+faststart', out],
    onProgress, onStatus, signal,
  )
  const mimeType = format === 'mp3' ? 'audio/mpeg' : 'video/mp4'
  return { blob: new Blob([new Uint8Array(bytes)], { type: mimeType }), mimeType, extension: format }
}

export async function convertVideoToGifWithFFmpeg(file: File, cfg: GifExportConfig): Promise<Blob> {
  const dur = Math.max(0.3, cfg.endTime - cfg.startTime).toFixed(2)
  const ratioMap: Record<string, string> = { '16:9': '16/9', '9:16': '9/16', '1:1': '1', '4:5': '4/5' }
  const cropFilter = ratioMap[cfg.aspect]
    ? `crop='min(iw,ih*${ratioMap[cfg.aspect]})':'min(ih,iw/(${ratioMap[cfg.aspect]}))',`
    : ''
  const speedFilter = cfg.speed !== 1 ? `setpts=${(1 / cfg.speed).toFixed(3)}*PTS,` : ''
  const revFilter = cfg.playbackMode === 'reverse' ? 'reverse,' : ''
  const vf = `${cropFilter}${speedFilter}${revFilter}fps=${cfg.fps},scale=${cfg.width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=${cfg.maxColors}:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`

  const bytes = await runFfmpegJob(
    file, 'gif',
    (inp, out) => ['-ss', cfg.startTime.toFixed(2), '-i', inp, '-t', dur, '-vf', vf, '-loop', cfg.loop ? '0' : '-1', out],
    cfg.onProgress, cfg.onStatus, cfg.signal,
  )
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' })
}
