import React from 'react'
import { motion } from 'framer-motion'
import type { ThemeIntensity } from '@/core/types/theme'
import type { ThemePresetConfig } from './themePresets'

export interface ThemeAmbientLayerProps {
  preset: ThemePresetConfig
  intensity?: ThemeIntensity
}

const INTENSITY_COUNTS: Record<ThemeIntensity, number> = {
  low: 8,
  medium: 18,
  high: 30,
}

const PARTICLE_SEEDS = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  leftPercent: ((i * 19 + 7) % 96) + 2,
  size: 11 + (i % 4) * 3,
  duration: 7 + (i % 5) * 2.2,
  delay: (i % 6) * 0.9,
  drift: (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 8),
}))

export const ThemeAmbientLayer: React.FC<ThemeAmbientLayerProps> = ({ preset, intensity = 'medium' }) => {
  if (preset.ambientGlyphs.length === 0) return null

  const isDown = preset.ambientDirection === 'down'
  const visibleParticles = PARTICLE_SEEDS.slice(0, INTENSITY_COUNTS[intensity])

  return (
    <>
      {visibleParticles.map((p) => {
        const glyph = preset.ambientGlyphs[p.id % preset.ambientGlyphs.length]
        const color = preset.ambientColors[p.id % preset.ambientColors.length]
        return (
          <motion.span
            key={`${preset.id}-${p.id}`}
            initial={{
              y: isDown ? '-5vh' : '105vh',
              x: 0,
              opacity: 0,
              rotate: 0,
            }}
            animate={{
              y: isDown ? ['-5vh', '105vh'] : ['105vh', '-5vh'],
              x: [0, p.drift, -p.drift * 0.6, 0],
              opacity: [0, 0.85, 0.85, 0],
              rotate: isDown ? 360 : 120,
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{
              position: 'fixed',
              left: `${p.leftPercent}%`,
              top: 0,
              fontSize: p.size,
              color,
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
