// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@/core/i18n'
import { CodeEditor } from '../CodeEditor'

describe('CodeEditor accessibility', () => {
  it('exposes explicit ariaLabel on CodeMirror textbox', () => {
    render(<CodeEditor value="{}" ariaLabel="Input JSON" />)
    expect(screen.getByRole('textbox', { name: 'Input JSON' })).toBeTruthy()
  })

  it('falls back to localized accessible name when ariaLabel and placeholder are omitted', () => {
    render(<CodeEditor value="{}" readOnly language="json" />)
    const textbox = screen.getByRole('textbox')
    expect(textbox.getAttribute('aria-label')?.trim().length).toBeGreaterThan(0)
  })
})
