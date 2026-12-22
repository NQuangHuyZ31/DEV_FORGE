export interface ParsedEnvEntry {
  key: string
  value: string
}

const KEY_REGEX = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * Parses standard .env file text into KEY/VALUE entries.
 * Ignores blank lines and # comments, preserves '=' inside values, and strips matching quotes.
 */
export function parseDotenv(raw: string): ParsedEnvEntry[] {
  const map = new Map<string, string>()
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIndex = line.indexOf('=')
    if (eqIndex <= 0) continue

    const key = line.slice(0, eqIndex).replace(/^export\s+/, '').trim()
    if (!KEY_REGEX.test(key)) continue

    let value = line.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1)
    }
    if (value === '') continue
    map.set(key, value)
  }

  return Array.from(map.entries()).map(([key, value]) => ({ key, value }))
}
