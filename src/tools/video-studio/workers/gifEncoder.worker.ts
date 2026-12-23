import { GIFEncoder, applyPalette, quantize } from 'gifenc'

type WorkerIn =
  | { type: 'init'; width: number; height: number; delayMs: number; maxColors?: number; repeat?: number }
  | { type: 'frame'; data: ArrayBuffer; index: number; delay?: number }
  | { type: 'finish' }

let gif: ReturnType<typeof GIFEncoder> | null = null
let outW = 0
let outH = 0
let delayMs = 100
let maxColors = 256
let repeatCount = 0

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  const msg = e.data
  if (msg.type === 'init') {
    outW = msg.width
    outH = msg.height
    delayMs = msg.delayMs
    maxColors = msg.maxColors ?? 256
    repeatCount = msg.repeat ?? 0
    gif = GIFEncoder()
    return
  }
  if (msg.type === 'frame' && gif) {
    const rgba = new Uint8ClampedArray(msg.data)
    const palette = quantize(rgba, maxColors)
    const index = applyPalette(rgba, palette)
    const repeat = msg.index === 0 && repeatCount >= 0 ? repeatCount : undefined
    gif.writeFrame(index, outW, outH, { palette, delay: msg.delay ?? delayMs, repeat })
    self.postMessage({ type: 'ack', index: msg.index })
    return
  }
  if (msg.type === 'finish' && gif) {
    gif.finish()
    const bytes = new Uint8Array(gif.bytes())
    self.postMessage({ type: 'done', buffer: bytes.buffer }, { transfer: [bytes.buffer] })
    gif = null
  }
}
