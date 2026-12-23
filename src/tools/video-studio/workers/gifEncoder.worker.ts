import { GIFEncoder, applyPalette, quantize } from 'gifenc'

type WorkerIn =
  | { type: 'init'; width: number; height: number; delayMs: number }
  | { type: 'frame'; data: ArrayBuffer; index: number }
  | { type: 'finish' }

let gif: ReturnType<typeof GIFEncoder> | null = null
let outW = 0
let outH = 0
let delayMs = 100

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  const msg = e.data
  if (msg.type === 'init') {
    outW = msg.width
    outH = msg.height
    delayMs = msg.delayMs
    gif = GIFEncoder()
    return
  }
  if (msg.type === 'frame' && gif) {
    const rgba = new Uint8ClampedArray(msg.data)
    const palette = quantize(rgba, 256)
    const index = applyPalette(rgba, palette)
    gif.writeFrame(index, outW, outH, { palette, delay: delayMs, repeat: msg.index === 0 ? 0 : undefined })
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
