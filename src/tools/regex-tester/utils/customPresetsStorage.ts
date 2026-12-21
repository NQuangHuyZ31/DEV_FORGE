import { getJsonStorageItem, setJsonStorageItem } from '@/core/utils/storage'
import type { RegexPreset } from '../configs/regexPresets'

const STORAGE_KEY = 'devforge:regex-tester:custom-presets:v1'

export function loadCustomPresets(): RegexPreset[] {
  const parsed = getJsonStorageItem<unknown>(STORAGE_KEY, [])
  return Array.isArray(parsed) ? (parsed as RegexPreset[]) : []
}

export function saveCustomPresets(presets: RegexPreset[]): void {
  setJsonStorageItem(STORAGE_KEY, presets)
}

export function upsertCustomPreset(
  presets: RegexPreset[],
  payload: Omit<RegexPreset, 'id' | 'isCustom'> & { id?: string },
): { presets: RegexPreset[]; saved: RegexPreset } {
  const idx = payload.id ? presets.findIndex((p) => p.id === payload.id) : -1
  const saved: RegexPreset = {
    id: idx >= 0 ? (payload.id as string) : `custom-${Date.now()}`,
    name: payload.name.trim() || 'Custom Preset',
    category: payload.category,
    pattern: payload.pattern,
    flags: payload.flags || 'g',
    description: payload.description.trim(),
    sampleText: payload.sampleText,
    isCustom: true,
  }
  const next = idx >= 0 ? presets.map((p, i) => (i === idx ? saved : p)) : [saved, ...presets]
  return { presets: next, saved }
}
