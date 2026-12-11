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
