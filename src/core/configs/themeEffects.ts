import type { ThemeEffectKey, ThemeIntensity } from '@/core/types/theme'

export const THEME_EFFECT_ITEMS: Array<{ key: ThemeEffectKey; label: string }> = [
  { key: 'clickBurst', label: 'Click Confetti & Shapes' },
  { key: 'clickRipple', label: 'Click Ripple Wave' },
  { key: 'cursorTrail', label: 'Cursor Glow Trail' },
  { key: 'cardSpotlight', label: 'Card Spotlight Hover' },
  { key: 'ambientParticles', label: 'Seasonal Ambient Particles' },
]

export const AMBIENT_INTENSITY_COUNTS: Record<ThemeIntensity, number> = {
  low: 8,
  medium: 18,
  high: 30,
}

export const AMBIENT_PARTICLE_SEEDS = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  leftPercent: ((i * 19 + 7) % 96) + 2,
  size: 11 + (i % 4) * 3,
  duration: 7 + (i % 5) * 2.2,
  delay: (i % 6) * 0.9,
  drift: (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 8),
}))
