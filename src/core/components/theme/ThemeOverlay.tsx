import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { CustomAnimationConfig, ThemeIntensity, WebsiteThemeId } from '@/core/types/theme'
import { useThemeOverlayEffects } from '@/core/hooks/useThemeOverlayEffects'
import { ThemeAmbientLayer } from './ThemeAmbientLayer'
import { THEME_PRESETS } from '@/core/configs/themePresets'

export interface ThemeOverlayProps {
  activeTheme: WebsiteThemeId
  enabled: boolean
  clickBurst: boolean
  clickRipple?: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity?: ThemeIntensity
  customConfig?: CustomAnimationConfig
}

export const ThemeOverlay: React.FC<ThemeOverlayProps> = ({
  activeTheme,
  enabled,
  clickBurst,
  clickRipple = true,
  cursorTrail,
  cardSpotlight,
  ambientParticles,
  intensity = 'medium',
  customConfig = {},
}) => {
  const preset = THEME_PRESETS[activeTheme] ?? THEME_PRESETS.default
  const accent = customConfig.accentColor?.trim() || preset.primaryColor
  const burstColors = customConfig.accentColor?.trim() ? [accent, ...preset.burstColors.slice(0, 3)] : preset.burstColors
  const customGlyphs = customConfig.customGlyphs?.trim()
    ? Array.from(customConfig.customGlyphs.trim()).filter((c) => c.trim().length > 0)
    : preset.ambientGlyphs
  const clickStyle = customConfig.clickStyle ?? preset.defaultClickStyle
  const trailStyle = customConfig.trailStyle ?? 'glow'

  const { ripples, auraX, auraY, trailX, trailY } = useThemeOverlayEffects(
    preset, intensity, enabled && clickBurst, enabled && clickRipple, enabled && cursorTrail, enabled && cardSpotlight,
    clickStyle, burstColors, customGlyphs,
  )

  if (!enabled) return null

  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden' }}>
      {ambientParticles && (
        <ThemeAmbientLayer preset={preset} intensity={intensity} ambientStyle={customConfig.ambientStyle ?? 'auto'} glyphs={customGlyphs} colors={burstColors} />
      )}

      {cursorTrail && (
        <>
          <motion.div
            style={{
              position: 'fixed', left: 0, top: 0, width: 32, height: 32, marginLeft: -16, marginTop: -16, borderRadius: '50%',
              background: trailStyle === 'ring' ? 'transparent' : `radial-gradient(circle, ${customConfig.accentColor || preset.auraColor} 0%, transparent 72%)`,
              border: trailStyle === 'ring' ? `1.5px solid ${accent}` : undefined,
              x: auraX, y: auraY,
            }}
          />
          {trailStyle === 'sparkle' ? (
            <motion.span style={{ position: 'fixed', left: 0, top: 0, marginLeft: -7, marginTop: -9, color: accent, fontSize: 16, x: trailX, y: trailY }}>
              ✦
            </motion.span>
          ) : (
            <motion.div
              style={{
                position: 'fixed', left: 0, top: 0, width: 12, height: 12, marginLeft: -6, marginTop: -6, borderRadius: '50%',
                background: customConfig.accentColor || preset.trailColor, x: trailX, y: trailY,
              }}
            />
          )}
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
            style={{ position: 'fixed', left: r.x - 16, top: r.y - 16, width: 32, height: 32, borderRadius: '50%', border: `2px solid ${burstColors[0]}` }}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
