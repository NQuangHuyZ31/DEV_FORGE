/**
 * Safely read a value from localStorage (returns fallback when storage is unavailable).
 */
export function getStorageItem(key: string, fallback: string | null = null): string | null {
  try {
    const value = localStorage.getItem(key)
    return value !== null ? value : fallback
  } catch {
    return fallback
  }
}

/**
 * Safely write a value to localStorage (ignores quota/privacy-mode errors).
 */
export function setStorageItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore storage errors
  }
}

/**
 * Safely read and JSON-parse a value from localStorage.
 */
export function getJsonStorageItem<T>(key: string, fallback: T): T {
  const raw = getStorageItem(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/**
 * Safely JSON-stringify and write a value to localStorage.
 */
export function setJsonStorageItem<T>(key: string, value: T): void {
  try {
    setStorageItem(key, JSON.stringify(value))
  } catch {
    // ignore serialization errors
  }
}
