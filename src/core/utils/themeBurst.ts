import confetti from 'canvas-confetti'
import type { ClickAnimationStyle, ThemeIntensity } from '@/core/types/theme'

const BURST_COUNTS: Record<ThemeIntensity, number> = { low: 10, medium: 16, high: 26 }

function buildShapes(glyphs: string[]): confetti.Shape[] {
  if (typeof confetti.shapeFromText !== 'function' || glyphs.length === 0) return []
  return glyphs.slice(0, 4).map((text) => confetti.shapeFromText({ text, scalar: 1.6 }))
}

export function triggerClickBurst(
  clientX: number,
  clientY: number,
  colors: string[],
  glyphs: string[],
  intensity: ThemeIntensity,
  style: ClickAnimationStyle,
): void {
  const origin = {
    x: Math.min(1, Math.max(0, clientX / Math.max(1, window.innerWidth))),
    y: Math.min(1, Math.max(0, clientY / Math.max(1, window.innerHeight))),
  }
  const count = BURST_COUNTS[intensity]
  try {
    if (style === 'fireworks') {
      void confetti({ particleCount: count, angle: 60, spread: 55, startVelocity: 26, scalar: 0.7, ticks: 55, origin, colors })
      void confetti({ particleCount: count, angle: 120, spread: 55, startVelocity: 26, scalar: 0.7, ticks: 55, origin, colors })
      return
    }
    const shapes = style === 'themed-shapes' ? buildShapes(glyphs) : style === 'starburst' ? ['star' as confetti.Shape] : undefined
    void confetti({
      particleCount: count,
      spread: style === 'starburst' ? 360 : 75,
      startVelocity: style === 'starburst' ? 22 : 18,
      scalar: style === 'themed-shapes' ? 1.15 : 0.7,
      ticks: 50,
      gravity: style === 'starburst' ? 0.35 : 0.65,
      origin,
      colors,
      ...(shapes && shapes.length > 0 ? { shapes } : {}),
    })
  } catch {
    // Ignore environments without Canvas 2D support (e.g., jsdom)
  }
}
