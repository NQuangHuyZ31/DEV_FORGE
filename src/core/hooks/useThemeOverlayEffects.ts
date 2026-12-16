import { useEffect, useRef, useState } from 'react'
import { useMotionValue, useSpring } from 'framer-motion'
import type { ClickAnimationStyle, ThemeIntensity } from '@/core/types/theme'
import type { ThemePresetConfig } from '@/core/configs/themePresets'
import { triggerClickBurst } from '@/core/utils/themeBurst'

export interface ClickRipple {
  id: number
  x: number
  y: number
}

export function useThemeOverlayEffects(
  preset: ThemePresetConfig,
  intensity: ThemeIntensity,
  showClickBurst: boolean,
  showClickRipple: boolean,
  showCursorTrail: boolean,
  showSpotlight: boolean,
  clickStyle: ClickAnimationStyle,
  burstColors: string[],
  customGlyphs: string[],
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
    if (!showClickBurst && !showClickRipple) return

    const handlePointerDown = (e: PointerEvent) => {
      if (showClickRipple) {
        const id = ++rippleIdRef.current
        setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }])
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((item) => item.id !== id))
        }, 480)
      }
      if (showClickBurst) {
        triggerClickBurst(e.clientX, e.clientY, burstColors, customGlyphs, intensity, clickStyle)
      }
    }

    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [burstColors, clickStyle, customGlyphs, intensity, showClickBurst, showClickRipple])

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
