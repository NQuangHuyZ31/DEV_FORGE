export function releaseCanvas(...canvases: Array<HTMLCanvasElement | null | undefined>): void {
  for (const canvas of canvases) {
    if (!canvas) continue
    canvas.width = 0
    canvas.height = 0
  }
}

export function revokeObjectUrl(url?: string | null): void {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url)
  }
}

export function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError')
  }
}
