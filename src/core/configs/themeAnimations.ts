import type { AmbientAnimationStyle, ClickAnimationStyle, CursorTrailStyle } from '@/core/types/theme'

export const CLICK_STYLE_OPTIONS: Array<{ value: ClickAnimationStyle; label: string }> = [
  { value: 'themed-shapes', label: 'Themed Shapes (Snow / Petals / Stars)' },
  { value: 'confetti', label: 'Classic Confetti' },
  { value: 'fireworks', label: 'Multi-Burst Fireworks' },
  { value: 'starburst', label: 'Radial Starburst' },
]

export const AMBIENT_STYLE_OPTIONS: Array<{ value: AmbientAnimationStyle; label: string }> = [
  { value: 'auto', label: 'Theme Default' },
  { value: 'snowfall', label: 'Snowfall' },
  { value: 'petals', label: 'Drifting Petals' },
  { value: 'fireflies', label: 'Floating Fireflies' },
  { value: 'bubbles', label: 'Rising Bubbles' },
  { value: 'matrix', label: 'Cyber Matrix Rain' },
  { value: 'stars', label: 'Twinkling Stars' },
  { value: 'none', label: 'None (Off)' },
]

export const TRAIL_STYLE_OPTIONS: Array<{ value: CursorTrailStyle; label: string }> = [
  { value: 'glow', label: 'Soft Aura Glow' },
  { value: 'ring', label: 'Precision Neon Ring' },
  { value: 'sparkle', label: 'Sparkle Star' },
]
