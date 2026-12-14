import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { ThemeIntensity, WebsiteThemeId } from '@/core/types/theme'
import { useThemeOverlayEffects } from '@/core/hooks/useThemeOverlayEffects'
import { ThemeAmbientLayer } from './ThemeAmbientLayer'
import { THEME_PRESETS } from '@/core/configs/themePresets'

export interface ThemeOverlayProps {
  activeTheme: WebsiteThemeId
  enabled: boolean
  clickBurst: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity?: ThemeIntensity
}

export const ThemeOverlay: React.FC<ThemeOverlayProps> = ({
  activeTheme,
  enabled,
  clickBurst,
  cursorTrail,
  cardSpotlight,
  ambientParticles,
  intensity = 'medium',
}) => {
  const preset = THEME_PRESETS[activeTheme] ?? THEME_PRESETS.default
  const showClickBurst = enabled && clickBurst
  const showCursorTrail = enabled && cursorTrail
  const showSpotlight = enabled && cardSpotlight
  const showAmbient = enabled && ambientParticles

  const { ripples, auraX, auraY, trailX, trailY } = useThemeOverlayEffects(
    preset,
    intensity,
    showClickBurst,
    showCursorTrail,
    showSpotlight,
  )

  if (!enabled) return null

  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden' }}
    >
      {showAmbient && <ThemeAmbientLayer preset={preset} intensity={intensity} />}

      {showCursorTrail && (
        <>
          <motion.div
            style={{
              position: 'fixed', left: 0, top: 0, width: 32, height: 32, marginLeft: -16, marginTop: -16,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${preset.auraColor} 0%, transparent 72%)`,
              x: auraX, y: auraY,
            }}
          />
          <motion.div
            style={{
              position: 'fixed', left: 0, top: 0, width: 14, height: 14, marginLeft: -7, marginTop: -7,
              borderRadius: '50%', background: preset.trailColor, x: trailX, y: trailY,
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
              position: 'fixed', left: r.x - 16, top: r.y - 16, width: 32, height: 32,
              borderRadius: '50%', border: `2px solid ${preset.burstColors[0]}`,
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
