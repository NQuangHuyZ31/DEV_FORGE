import React, { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { theme } from 'antd'
import type { UiEffectsSettings } from '@/core/types/effects'

interface ClickRipple {
  id: number
  x: number
  y: number
}

export interface InteractiveEffectsOverlayProps {
  settings: UiEffectsSettings
}

export const InteractiveEffectsOverlay: React.FC<InteractiveEffectsOverlayProps> = ({ settings }) => {
  const { token } = theme.useToken()
  const [ripples, setRipples] = useState<ClickRipple[]>([])
  const rippleIdRef = useRef(0)

  const mouseX = useMotionValue(-300)
  const mouseY = useMotionValue(-300)
  const auraX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.5 })
  const auraY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.5 })
  const trailX = useSpring(mouseX, { stiffness: 140, damping: 24, mass: 0.8 })
  const trailY = useSpring(mouseY, { stiffness: 140, damping: 24, mass: 0.8 })

  const showClickBurst = settings.enabled && settings.clickBurst
  const showCursorTrail = settings.enabled && settings.cursorTrail
  const showSpotlight = settings.enabled && settings.cardSpotlight

  useEffect(() => {
    document.body.classList.toggle('effects-spotlight-on', showSpotlight)
    return () => document.body.classList.remove('effects-spotlight-on')
  }, [showSpotlight])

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
          particleCount: 16,
          spread: 70,
          startVelocity: 18,
          scalar: 0.65,
          ticks: 45,
          gravity: 0.6,
          origin: {
            x: Math.min(1, Math.max(0, e.clientX / Math.max(1, window.innerWidth))),
            y: Math.min(1, Math.max(0, e.clientY / Math.max(1, window.innerHeight))),
          },
          colors: [token.colorPrimary, '#722ed1', '#13c2c2', '#faad14'],
          disableForReducedMotion: true,
        })
      } catch {
        // Ignore environments without Canvas 2D support (e.g., jsdom)
      }
    }

    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [showClickBurst, token.colorPrimary])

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

  if (!settings.enabled) return null

  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden' }}
    >
      {showCursorTrail && (
        <>
          <motion.div
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: 32,
              height: 32,
              marginLeft: -16,
              marginTop: -16,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${token.colorPrimary}55 0%, transparent 72%)`,
              x: auraX,
              y: auraY,
            }}
          />
          <motion.div
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: 14,
              height: 14,
              marginLeft: -7,
              marginTop: -7,
              borderRadius: '50%',
              background: '#722ed166',
              x: trailX,
              y: trailY,
            }}
          />
        </>
      )}

      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ scale: 0.2, opacity: 0.75 }}
            animate={{ scale: 2.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{
              position: 'fixed',
              left: r.x - 16,
              top: r.y - 16,
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: `2px solid ${token.colorPrimary}`,
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
