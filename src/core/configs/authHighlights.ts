export interface AuthHighlightConfig {
  iconName: 'safety' | 'google' | 'lock'
  title: string
  desc: string
}

export const AUTH_HIGHLIGHTS: AuthHighlightConfig[] = [
  {
    iconName: 'safety',
    title: 'Two-Step Account Protection',
    desc: 'Extra verification and recovery codes to keep your account safe.',
  },
  {
    iconName: 'google',
    title: 'Fast Google Sign-In',
    desc: 'Sign in quickly using your existing Google account.',
  },
  {
    iconName: 'lock',
    title: 'Privacy-First Utilities',
    desc: 'Core utilities run locally without sending your payloads.',
  },
]
