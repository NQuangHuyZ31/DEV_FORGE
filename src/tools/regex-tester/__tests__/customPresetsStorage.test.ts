import { describe, it, expect } from 'vitest'
import { upsertCustomPreset } from '../utils/customPresetsStorage'

describe('Custom Regex Presets Storage', () => {
  it('creates and updates custom regex presets', () => {
    const first = upsertCustomPreset([], {
      name: 'Invoice Code',
      category: 'custom',
      pattern: '^INV-\\d{4}$',
      flags: 'g',
      description: 'Invoice numbers',
      sampleText: 'INV-2026',
    })
    expect(first.presets).toHaveLength(1)
    expect(first.saved.isCustom).toBe(true)

    const updated = upsertCustomPreset(first.presets, {
      id: first.saved.id,
      name: 'Invoice Code v2',
      category: 'validation',
      pattern: '^INV-\\d{6}$',
      flags: 'gi',
      description: 'Updated invoice numbers',
      sampleText: 'INV-202601',
    })
    expect(updated.presets).toHaveLength(1)
    expect(updated.presets[0].name).toBe('Invoice Code v2')
  })
})
