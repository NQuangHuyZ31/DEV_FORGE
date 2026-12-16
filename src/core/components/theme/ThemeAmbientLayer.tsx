import React from 'react'
import { motion } from 'framer-motion'
import type { AmbientAnimationStyle, ThemeIntensity } from '@/core/types/theme'
import type { ThemePresetConfig } from '@/core/configs/themePresets'
import { AMBIENT_INTENSITY_COUNTS, AMBIENT_PARTICLE_SEEDS } from '@/core/configs/themeEffects'

export interface ThemeAmbientLayerProps {
  preset: ThemePresetConfig
  intensity?: ThemeIntensity
  ambientStyle?: AmbientAnimationStyle
  glyphs?: string[]
  colors?: string[]
}

const STYLE_GLYPHS: Record<Exclude<AmbientAnimationStyle, 'auto' | 'none'>, string[]> = {
  snowfall: ['❄', '❅', '❆'],
  petals: ['🌸', '✿', '❀'],
  fireflies: ['✦', '•', '✧'],
  bubbles: ['○', '◌', '◯'],
  matrix: ['0', '1', '⚡', '◈'],
  stars: ['✦', '✧', '★'],
}

export const ThemeAmbientLayer: React.FC<ThemeAmbientLayerProps> = ({
  preset,
  intensity = 'medium',
  ambientStyle = 'auto',
  glyphs,
  colors,
}) => {
  const resolvedStyle = ambientStyle === 'auto' ? preset.defaultAmbientStyle : ambientStyle
  if (resolvedStyle === 'none') return null

  const activeGlyphs = glyphs && glyphs.length > 0 ? glyphs : (preset.ambientGlyphs.length > 0 ? preset.ambientGlyphs : STYLE_GLYPHS[resolvedStyle])
  const activeColors = colors && colors.length > 0 ? colors : (preset.ambientColors.length > 0 ? preset.ambientColors : preset.burstColors)
  const isRising = resolvedStyle === 'fireflies' || resolvedStyle === 'bubbles'
  const isStars = resolvedStyle === 'stars'
  const visibleParticles = AMBIENT_PARTICLE_SEEDS.slice(0, AMBIENT_INTENSITY_COUNTS[intensity])

  return (
    <>
      {visibleParticles.map((p) => {
        const glyph = activeGlyphs[p.id % activeGlyphs.length]
        const color = activeColors[p.id % activeColors.length]
        const initialY = isStars ? `${(p.id * 17) % 92}vh` : isRising ? '105vh' : '-5vh'
        const animateY = isStars ? initialY : isRising ? ['105vh', '-5vh'] : ['-5vh', '105vh']
        return (
          <motion.span
            key={`${preset.id}-${resolvedStyle}-${p.id}`}
            initial={{ y: initialY, x: 0, opacity: 0, rotate: 0, scale: isStars ? 0.6 : 1 }}
            animate={{
              y: animateY,
              x: isStars ? 0 : resolvedStyle === 'matrix' ? 0 : [0, p.drift, -p.drift * 0.6, 0],
              opacity: isStars ? [0.15, 0.95, 0.15] : [0, 0.85, 0.85, 0],
              rotate: resolvedStyle === 'matrix' || isStars ? 0 : isRising ? 120 : 360,
              scale: isStars ? [0.6, 1.2, 0.6] : 1,
            }}
            transition={{ duration: isStars ? 2.5 + (p.id % 4) : p.duration, delay: p.delay, repeat: Infinity, ease: 'linear' }}
            style={{
              position: 'fixed',
              left: `${p.leftPercent}%`,
              top: 0,
              fontSize: p.size,
              color,
              fontFamily: resolvedStyle === 'matrix' ? 'monospace' : undefined,
              userSelect: 'none',
              textShadow: `0 0 8px ${color}`,
            }}
          >
            {glyph}
          </motion.span>
        )
      })}
    </>
  )
}
