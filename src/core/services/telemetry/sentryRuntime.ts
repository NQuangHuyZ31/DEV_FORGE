const STORAGE_KEY = 'devforge_sentry_sdk_v1'

interface StoredSentryConfig {
  enabled: boolean
  dsn: string | null
}

let initializedDsn: string | null = null

export function loadStoredSentrySdk(): StoredSentryConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<StoredSentryConfig>) : null
    return {
      enabled: Boolean(parsed?.enabled),
      dsn: typeof parsed?.dsn === 'string' && parsed.dsn.trim() !== '' ? parsed.dsn.trim() : null,
    }
  } catch {
    return { enabled: false, dsn: null }
  }
}

export function saveStoredSentrySdk(enabled: boolean, dsn: string | null): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, dsn: dsn?.trim() || null }))
  } catch {
    // ignore storage quota errors
  }
  if (enabled && dsn?.trim()) {
    void initRuntimeSentry(dsn.trim())
  }
}

export async function initRuntimeSentry(dsn: string): Promise<void> {
  const clean = dsn.trim()
  if (!clean || initializedDsn === clean) return
  initializedDsn = clean
  const Sentry = await import('@sentry/react')
  Sentry.init({
    dsn: clean,
    release: typeof __APP_VERSION__ === 'string' ? `devforge@${__APP_VERSION__}` : undefined,
    tracesSampleRate: 0.2,
  })
}

export function bootRuntimeSentryFromStorage(): void {
  const cfg = loadStoredSentrySdk()
  if (cfg.enabled && cfg.dsn) {
    void initRuntimeSentry(cfg.dsn)
  }
}

export async function sendTestSentryError(): Promise<string> {
  const cfg = loadStoredSentrySdk()
  if (!cfg.enabled || !cfg.dsn) {
    throw new Error('Sentry SDK is not enabled or DSN is empty.')
  }
  await initRuntimeSentry(cfg.dsn)
  const Sentry = await import('@sentry/react')
  return Sentry.captureException(new Error(`DevForge Sentry Test Error (${new Date().toISOString()})`))
}
