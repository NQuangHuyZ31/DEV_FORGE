// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AiAssistButton } from '../AiAssistButton'
import { extractCodeBlock } from '@/core/hooks/useAiAssist'
import { aiApi } from '@/core/services/ai/aiApi'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@/core/services/ai/aiApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/core/services/ai/aiApi')>()
  return {
    ...actual,
    aiApi: {
      ...actual.aiApi,
      streamComplete: vi.fn(),
    },
  }
})

describe('AiAssistButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('extractCodeBlock strips markdown fences cleanly', () => {
    expect(extractCodeBlock('```sql\nSELECT * FROM users;\n```')).toBe('SELECT * FROM users;')
    expect(extractCodeBlock('SELECT 1;')).toBe('SELECT 1;')
  })

  it('streams AI response on preset click and applies transformed output', async () => {
    vi.mocked(aiApi.streamComplete).mockImplementation(async (_prompt, _sys, _conn, handlers) => {
      handlers.onDelta('```sql\nSELECT id FROM orders;\n```')
      handlers.onDone({ model: 'gemini-3.5', latency_ms: 120, provider: 'gemini' })
    })
    const onApply = vi.fn()

    render(
      <AiAssistButton
        title="SQL AI"
        systemPrompt="SQL expert"
        taskRole="coding"
        presets={[{ key: 'gen', label: 'Generate SQL', prompt: 'List orders' }]}
        buildContextPrompt={(inst) => `Context: ${inst}`}
        transformApply={extractCodeBlock}
        onApply={onApply}
      />,
    )

    fireEvent.click(screen.getByText('aiAssist.button'))
    fireEvent.click(screen.getByText('Generate SQL'))

    await waitFor(() => {
      expect(aiApi.streamComplete).toHaveBeenCalledWith(
        'Context: List orders',
        'SQL expert',
        undefined,
        expect.any(Object),
        expect.any(AbortSignal),
        'coding',
      )
    })

    await waitFor(() => {
      expect(screen.getByText('aiAssist.apply')).toBeEnabled()
    })
    fireEvent.click(screen.getByText('aiAssist.apply'))
    expect(onApply).toHaveBeenCalledWith('SELECT id FROM orders;')
  })
})
