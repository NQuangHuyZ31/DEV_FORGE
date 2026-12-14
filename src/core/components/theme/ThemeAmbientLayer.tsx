import React from 'react'
import { motion } from 'framer-motion'
import type { ThemeIntensity } from '@/core/types/theme'
import type { ThemePresetConfig } from '@/core/configs/themePresets'
import { AMBIENT_INTENSITY_COUNTS, AMBIENT_PARTICLE_SEEDS } from '@/core/configs/themeEffects'

export interface ThemeAmbientLayerProps {
  preset: ThemePresetConfig
  intensity?: ThemeIntensity
}

export const ThemeAmbientLayer: React.FC<ThemeAmbientLayerProps> = ({ preset, intensity = 'medium' }) => {
  if (preset.ambientGlyphs.length === 0) return null

  const isDown = preset.ambientDirection === 'down'
  const visibleParticles = AMBIENT_PARTICLE_SEEDS.slice(0, AMBIENT_INTENSITY_COUNTS[intensity])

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
