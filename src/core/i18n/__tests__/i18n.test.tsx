// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n, { LANG_STORAGE_KEY } from '../index'
import enCommon from '../locales/en/common.json'
import enPanels from '../locales/en/panels.json'
import enTools from '../locales/en/tools.json'
import viCommon from '../locales/vi/common.json'
import viPanels from '../locales/vi/panels.json'
import viTools from '../locales/vi/tools.json'
import { LanguageSwitcher } from '@/core/components/common/LanguageSwitcher'

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k
    return v && typeof v === 'object' && !Array.isArray(v)
      ? collectKeys(v as Record<string, unknown>, path)
      : [path]
  })
}

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
})

describe('i18n EN/VI support', () => {
  it('keeps identical translation keys between en and vi dictionaries', () => {
    expect(collectKeys(viCommon).sort()).toEqual(collectKeys(enCommon).sort())
    expect(collectKeys(viTools).sort()).toEqual(collectKeys(enTools).sort())
    expect(collectKeys(viPanels).sort()).toEqual(collectKeys(enPanels).sort())
  })

  it('switches language between EN and VI and persists to localStorage', () => {
    render(<LanguageSwitcher />)
    fireEvent.click(screen.getByText('VI'))
    expect(i18n.language).toBe('vi')
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('vi')

    fireEvent.click(screen.getByText('EN'))
    expect(i18n.language).toBe('en')
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('en')
  })
})
