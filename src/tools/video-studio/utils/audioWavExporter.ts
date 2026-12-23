/**
 * Pure Web Audio API WAV extractor (16-bit PCM, zero external dependencies).
 */
function writeString(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

export function encodeAudioBufferToWav(
  audioBuffer: AudioBuffer,
  startSec = 0,
  endSec = audioBuffer.duration,
): Blob {
  const sampleRate = audioBuffer.sampleRate
  const numChannels = Math.min(2, audioBuffer.numberOfChannels)
  const startSample = Math.max(0, Math.floor(startSec * sampleRate))
  const endSample = Math.min(audioBuffer.length, Math.max(startSample + 1, Math.floor(endSec * sampleRate)))
  const frameCount = endSample - startSample

  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = frameCount * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true)  // PCM format
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true) // bits per sample
  writeString(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  const channels = Array.from({ length: numChannels }, (_, ch) => audioBuffer.getChannelData(ch))
  let offset = 44
  for (let i = 0; i < frameCount; i++) {
    const idx = startSample + i
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][idx] ?? 0))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

async function decodeFileAudio(ctx: AudioContext, file: File): Promise<AudioBuffer> {
  const buffer = await file.arrayBuffer()
  try {
    const decoded = await ctx.decodeAudioData(buffer)
    if (decoded.numberOfChannels === 0 || decoded.length === 0) {
      throw new Error('NO_AUDIO_TRACK')
    }
    return decoded
  } catch (err) {
    if (err instanceof Error && err.message === 'NO_AUDIO_TRACK') throw err
    if (err instanceof DOMException && err.name === 'EncodingError') {
      throw new Error('NO_AUDIO_TRACK')
    }
    throw err
  }
}

export async function extractAudioToWav(
  file: File,
  startSec: number,
  endSec: number,
): Promise<Blob> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) throw new Error('Web Audio API is not supported in this browser.')

  const ctx = new AudioCtx()
  try {
    const decoded = await decodeFileAudio(ctx, file)
    return encodeAudioBufferToWav(decoded, startSec, endSec)
  } finally {
    await ctx.close()
  }
}
