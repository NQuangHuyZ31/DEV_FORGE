import type { WebsiteThemeId } from '@/core/types/theme'

export interface ThemePresetConfig {
  id: WebsiteThemeId
  label: string
  badge: string
  description: string
  primaryColor: string
  burstColors: string[]
  trailColor: string
  auraColor: string
  spotlightColor: string
  ambientGlyphs: string[]
  ambientColors: string[]
  ambientDirection: 'down' | 'float'
}

export const THEME_PRESETS: Record<WebsiteThemeId, ThemePresetConfig> = {
  default: {
    id: 'default',
    label: 'Default Tech',
    badge: 'Core',
    description: 'Clean blue & violet interactive sparks',
    primaryColor: '#1677ff',
    burstColors: ['#1677ff', '#722ed1', '#13c2c2', '#faad14'],
    trailColor: '#722ed166',
    auraColor: '#1677ff55',
    spotlightColor: 'rgba(22, 119, 255, 0.12)',
    ambientGlyphs: [],
    ambientColors: [],
    ambientDirection: 'down',
  },
  winter: {
    id: 'winter',
    label: 'Winter Snowfall',
    badge: 'Season',
    description: 'Gentle falling snowflakes & icy frost sparks',
    primaryColor: '#0284c7',
    burstColors: ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'],
    trailColor: '#7dd3fc66',
    auraColor: '#38bdf855',
    spotlightColor: 'rgba(56, 189, 248, 0.14)',
    ambientGlyphs: ['❄', '❅', '❆'],
    ambientColors: ['#bae6fd', '#e0f2fe', '#7dd3fc'],
    ambientDirection: 'down',
  },
  summer: {
    id: 'summer',
    label: 'Summer Sunshine',
    badge: 'Season',
    description: 'Warm floating fireflies & tropical sunset sparks',
    primaryColor: '#d97706',
    burstColors: ['#facc15', '#fb923c', '#2dd4bf', '#fde047'],
    trailColor: '#fb923c66',
    auraColor: '#facc1555',
    spotlightColor: 'rgba(250, 204, 21, 0.14)',
    ambientGlyphs: ['✦', '☀', '•'],
    ambientColors: ['#fde047', '#fb923c', '#5eead4'],
    ambientDirection: 'float',
  },
  tet: {
    id: 'tet',
    label: 'Lunar New Year (Tết)',
    badge: 'Festival',
    description: 'Drifting apricot/peach blossoms & lucky red-gold bursts',
    primaryColor: '#dc2626',
    burstColors: ['#ef4444', '#facc15', '#f97316', '#fde047'],
    trailColor: '#ef444466',
    auraColor: '#facc1566',
    spotlightColor: 'rgba(239, 68, 68, 0.13)',
    ambientGlyphs: ['✿', '❀', '✦'],
    ambientColors: ['#facc15', '#fb7185', '#fde047'],
    ambientDirection: 'down',
  },
  christmas: {
    id: 'christmas',
    label: 'Christmas',
    badge: 'Festival',
    description: 'Festive snow & red-green-gold holiday sparkles',
    primaryColor: '#15803d',
    burstColors: ['#ef4444', '#22c55e', '#facc15', '#ffffff'],
    trailColor: '#22c55e66',
    auraColor: '#ef444455',
    spotlightColor: 'rgba(34, 197, 94, 0.13)',
    ambientGlyphs: ['❄', '★', '❅'],
    ambientColors: ['#ffffff', '#fca5a5', '#86efac'],
    ambientDirection: 'down',
  },
  halloween: {
    id: 'halloween',
    label: 'Halloween',
    badge: 'Festival',
    description: 'Floating twilight embers & purple-amber sparks',
    primaryColor: '#ea580c',
    burstColors: ['#f97316', '#9333ea', '#facc15', '#c084fc'],
    trailColor: '#9333ea66',
    auraColor: '#f9731655',
    spotlightColor: 'rgba(147, 51, 234, 0.15)',
    ambientGlyphs: ['✦', '•', '✧'],
    ambientColors: ['#fb923c', '#c084fc', '#fde047'],
    ambientDirection: 'float',
  },
}
