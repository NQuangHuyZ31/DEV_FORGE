export const DEFAULT_URL_INPUT =
  'https://api.devforge.dev/search?q=lập trình viên&category=công cụ&lang=vi 🇻🇳'

export const SAMPLE_PARSER_URL =
  'https://api.devforge.dev:8443/v1/tools/search?q=json+formatter&page=1&sort=desc#results'

export const DEFAULT_UTM_BASE_URL = 'https://devforge.dev/json-formatter'

export interface UtmPreset {
  label: string
  source: string
  medium: string
  campaign: string
}

export const UTM_PRESETS: UtmPreset[] = [
  { label: 'Facebook Ads', source: 'facebook', medium: 'cpc', campaign: 'spring_launch' },
  { label: 'Google Search', source: 'google', medium: 'cpc', campaign: 'brand_search' },
  { label: 'Newsletter', source: 'newsletter', medium: 'email', campaign: 'weekly_digest' },
  { label: 'GitHub README', source: 'github', medium: 'referral', campaign: 'open_source' },
]
