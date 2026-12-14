import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { useMotionValue, useSpring } from 'framer-motion'
import type { ThemeIntensity } from '@/core/types/theme'
import type { ThemePresetConfig } from '@/core/components/theme/themePresets'

export interface ClickRipple {
  id: number
  x: number
  y: number
}

const BURST_COUNTS: Record<ThemeIntensity, number> = {
  low: 10,
  medium: 16,
  high: 26,
}

export function useThemeOverlayEffects(
  preset: ThemePresetConfig,
  intensity: ThemeIntensity,
  showClickBurst: boolean,
  showCursorTrail: boolean,
  showSpotlight: boolean,
) {
  const [ripples, setRipples] = useState<ClickRipple[]>([])
  const rippleIdRef = useRef(0)

  const mouseX = useMotionValue(-300)
  const mouseY = useMotionValue(-300)
  const auraX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.5 })
  const auraY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.5 })
  const trailX = useSpring(mouseX, { stiffness: 140, damping: 24, mass: 0.8 })
  const trailY = useSpring(mouseY, { stiffness: 140, damping: 24, mass: 0.8 })

  useEffect(() => {
    document.body.classList.toggle('effects-spotlight-on', showSpotlight)
    document.body.style.setProperty('--spotlight-color', preset.spotlightColor)
    return () => {
      document.body.classList.remove('effects-spotlight-on')
      document.body.style.removeProperty('--spotlight-color')
    }
  }, [preset.spotlightColor, showSpotlight])

  useEffect(() => {
    if (!showClickBurst) return

    const handlePointerDown = (e: PointerEvent) => {
      const id = ++rippleIdRef.current
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }])
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id))
      }, 480)

      try {
        void confetti({
          particleCount: BURST_COUNTS[intensity],
          spread: 70,
          startVelocity: 18,
          scalar: 0.65,
          ticks: 45,
          gravity: 0.6,
          origin: {
            x: Math.min(1, Math.max(0, e.clientX / Math.max(1, window.innerWidth))),
            y: Math.min(1, Math.max(0, e.clientY / Math.max(1, window.innerHeight))),
          },
          colors: preset.burstColors,
          disableForReducedMotion: true,
        })
      } catch {
        // Ignore environments without Canvas 2D support (e.g., jsdom)
      }
    }

    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [intensity, preset.burstColors, showClickBurst])

  useEffect(() => {
    if (!showCursorTrail && !showSpotlight) return

    const handlePointerMove = (e: PointerEvent) => {
      if (showCursorTrail) {
        mouseX.set(e.clientX)
        mouseY.set(e.clientY)
      }
      if (showSpotlight && e.target instanceof Element) {
        const card = e.target.closest('.ant-card, .editor-card') as HTMLElement | null
        if (card) {
          const rect = card.getBoundingClientRect()
          card.style.setProperty('--spotlight-x', `${e.clientX - rect.left}px`)
          card.style.setProperty('--spotlight-y', `${e.clientY - rect.top}px`)
        }
      }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [mouseX, mouseY, showCursorTrail, showSpotlight])

  return { ripples, auraX, auraY, trailX, trailY }
}
