export function knockoutCenterWhiteData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance = 35,
): void {
  const cx = Math.floor(width / 2)
  const cy = Math.floor(height / 2)
  const centerIdx = (cy * width + cx) * 4
  if (data[centerIdx + 3] < 245) return

  const minRgb = Math.max(0, 255 - tolerance)
  const isNearWhite = (pixelIdx: number): boolean => {
    const i = pixelIdx * 4
    return data[i + 3] > 0 && data[i] >= minRgb && data[i + 1] >= minRgb && data[i + 2] >= minRgb
  }

  const start = cy * width + cx
  if (!isNearWhite(start)) return

  const total = width * height
  const visited = new Uint8Array(total)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0
  queue[tail++] = start
  visited[start] = 1

  while (head < tail) {
    const pos = queue[head++]
    data[pos * 4 + 3] = 0
    const x = pos % width
    const y = (pos - x) / width
    const neighbors = [
      x > 0 ? pos - 1 : -1,
      x + 1 < width ? pos + 1 : -1,
      y > 0 ? pos - width : -1,
      y + 1 < height ? pos + width : -1,
    ]
    for (const next of neighbors) {
      if (next >= 0 && !visited[next] && isNearWhite(next)) {
        visited[next] = 1
        queue[tail++] = next
      }
    }
  }
}

export function knockoutCenterWhite(img: HTMLImageElement, tolerance = 35): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.drawImage(img, 0, 0)
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  knockoutCenterWhiteData(imgData.data, canvas.width, canvas.height, tolerance)
  ctx.putImageData(imgData, 0, 0)
  return canvas
}
