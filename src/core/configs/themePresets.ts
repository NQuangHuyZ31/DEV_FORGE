import type { AmbientAnimationStyle, ClickAnimationStyle, WebsiteThemeId } from '@/core/types/theme'

export interface ThemePresetConfig {
  id: WebsiteThemeId
  label: string
  badge: string
  primaryColor: string
  burstColors: string[]
  trailColor: string
  auraColor: string
  spotlightColor: string
  ambientGlyphs: string[]
  ambientColors: string[]
  ambientDirection: 'down' | 'float'
  defaultClickStyle: ClickAnimationStyle
  defaultAmbientStyle: Exclude<AmbientAnimationStyle, 'auto'>
}

export const THEME_PRESETS: Record<WebsiteThemeId, ThemePresetConfig> = {
  default: {
    id: 'default', label: 'Default Tech', badge: 'Core', primaryColor: '#1677ff',
    burstColors: ['#1677ff', '#722ed1', '#13c2c2', '#faad14'], trailColor: '#722ed166', auraColor: '#1677ff55',
    spotlightColor: 'rgba(22, 119, 255, 0.12)', ambientGlyphs: [], ambientColors: [],
    ambientDirection: 'down', defaultClickStyle: 'confetti', defaultAmbientStyle: 'none',
  },
  winter: {
    id: 'winter', label: 'Winter Snowfall', badge: 'Season', primaryColor: '#0284c7',
    burstColors: ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'], trailColor: '#7dd3fc66', auraColor: '#38bdf855',
    spotlightColor: 'rgba(56, 189, 248, 0.14)', ambientGlyphs: ['❄', '❅', '❆'], ambientColors: ['#bae6fd', '#e0f2fe', '#7dd3fc'],
    ambientDirection: 'down', defaultClickStyle: 'themed-shapes', defaultAmbientStyle: 'snowfall',
  },
  summer: {
    id: 'summer', label: 'Summer Sunshine', badge: 'Season', primaryColor: '#d97706',
    burstColors: ['#facc15', '#fb923c', '#2dd4bf', '#fde047'], trailColor: '#fb923c66', auraColor: '#facc1555',
    spotlightColor: 'rgba(250, 204, 21, 0.14)', ambientGlyphs: ['✦', '☀', '•'], ambientColors: ['#fde047', '#fb923c', '#5eead4'],
    ambientDirection: 'float', defaultClickStyle: 'starburst', defaultAmbientStyle: 'fireflies',
  },
  tet: {
    id: 'tet', label: 'Lunar New Year (Tết)', badge: 'Festival', primaryColor: '#dc2626',
    burstColors: ['#ef4444', '#facc15', '#f97316', '#fde047'], trailColor: '#ef444466', auraColor: '#facc1566',
    spotlightColor: 'rgba(239, 68, 68, 0.13)', ambientGlyphs: ['✿', '❀', '✦'], ambientColors: ['#facc15', '#fb7185', '#fde047'],
    ambientDirection: 'down', defaultClickStyle: 'fireworks', defaultAmbientStyle: 'petals',
  },
  christmas: {
    id: 'christmas', label: 'Christmas', badge: 'Festival', primaryColor: '#15803d',
    burstColors: ['#ef4444', '#22c55e', '#facc15', '#ffffff'], trailColor: '#22c55e66', auraColor: '#ef444455',
    spotlightColor: 'rgba(34, 197, 94, 0.13)', ambientGlyphs: ['❄', '★', '❅'], ambientColors: ['#ffffff', '#fca5a5', '#86efac'],
    ambientDirection: 'down', defaultClickStyle: 'themed-shapes', defaultAmbientStyle: 'snowfall',
  },
  halloween: {
    id: 'halloween', label: 'Halloween', badge: 'Festival', primaryColor: '#ea580c',
    burstColors: ['#f97316', '#9333ea', '#facc15', '#c084fc'], trailColor: '#9333ea66', auraColor: '#f9731655',
    spotlightColor: 'rgba(147, 51, 234, 0.15)', ambientGlyphs: ['✦', '•', '✧'], ambientColors: ['#fb923c', '#c084fc', '#fde047'],
    ambientDirection: 'float', defaultClickStyle: 'themed-shapes', defaultAmbientStyle: 'fireflies',
  },
  sakura: {
    id: 'sakura', label: 'Sakura Blossom', badge: 'Season', primaryColor: '#ec4899',
    burstColors: ['#f9a8d4', '#f472b6', '#fbcfe8', '#ffffff'], trailColor: '#f472b666', auraColor: '#f9a8d455',
    spotlightColor: 'rgba(236, 72, 153, 0.14)', ambientGlyphs: ['🌸', '❀', '✿'], ambientColors: ['#fbcfe8', '#f9a8d4', '#f472b6'],
    ambientDirection: 'down', defaultClickStyle: 'themed-shapes', defaultAmbientStyle: 'petals',
  },
  cyberpunk: {
    id: 'cyberpunk', label: 'Cyberpunk Matrix', badge: 'Tech', primaryColor: '#06b6d4',
    burstColors: ['#22d3ee', '#e879f9', '#38bdf8', '#a855f7'], trailColor: '#22d3ee66', auraColor: '#e879f955',
    spotlightColor: 'rgba(6, 182, 212, 0.15)', ambientGlyphs: ['0', '1', '⚡', '◈'], ambientColors: ['#22d3ee', '#e879f9', '#4ade80'],
    ambientDirection: 'down', defaultClickStyle: 'starburst', defaultAmbientStyle: 'matrix',
  },
  aurora: {
    id: 'aurora', label: 'Northern Aurora', badge: 'Nature', primaryColor: '#10b981',
    burstColors: ['#34d399', '#22d3ee', '#818cf8', '#a7f3d0'], trailColor: '#34d39966', auraColor: '#818cf855',
    spotlightColor: 'rgba(16, 185, 129, 0.14)', ambientGlyphs: ['✦', '✧', '•'], ambientColors: ['#34d399', '#22d3ee', '#a5b4fc'],
    ambientDirection: 'float', defaultClickStyle: 'starburst', defaultAmbientStyle: 'stars',
  },
}
