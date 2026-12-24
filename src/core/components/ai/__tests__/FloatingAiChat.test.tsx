// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FloatingAiChat } from '../FloatingAiChat'
import { aiApi, notifyAiConnectionsUpdated } from '@/core/services/ai/aiApi'
import type { AiConnectionItem } from '@/core/types/ai'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts?.tool ? `${key}:${String(opts.tool)}` : key,
  }),
}))

vi.mock('@/core/services/ai/aiApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/core/services/ai/aiApi')>()
  return {
    ...actual,
    aiApi: {
      ...actual.aiApi,
      listConnections: vi.fn(),
      complete: vi.fn(),
      streamComplete: vi.fn(),
    },
  }
})

const makeConnection = (overrides: Partial<AiConnectionItem> = {}): AiConnectionItem => ({
  id: 1,
  provider: 'gemini',
  label: 'My Gemini',
  masked_key: 'AIza••••1234',
  base_url: null,
  model: 'gemini-3.5-flash-lite',
  temperature: 0.3,
  max_tokens: 2048,
  system_instruction: null,
  task_role: 'general',
  is_default: true,
  is_fallback: false,
  is_active: true,
  last_tested_at: null,
  total_requests: 0,
  total_tokens: 0,
  last_latency_ms: null,
  last_error: null,
  ...overrides,
})

describe('FloatingAiChat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('renders nothing when no active AI connection exists', async () => {
    vi.mocked(aiApi.listConnections).mockResolvedValue([makeConnection({ is_active: false })])

    const { container } = render(<FloatingAiChat userId={10} />)

    await waitFor(() => expect(aiApi.listConnections).toHaveBeenCalledTimes(1))
    expect(container.firstChild).toBeNull()
  })

  it('opens chat, sends prompt, renders markdown reply, and clears session history', async () => {
    vi.mocked(aiApi.listConnections).mockResolvedValue([makeConnection()])
    vi.mocked(aiApi.streamComplete).mockImplementation(async (_prompt, _sys, _connId, handlers) => {
      handlers.onDelta('Hello ')
      handlers.onDelta('**DevForge**!')
      handlers.onDone({ model: 'gemini-3.5-flash-lite', latency_ms: 120, provider: 'gemini' })
    })

    render(<FloatingAiChat userId={10} activeToolName="JSON Formatter" />)

    const trigger = await screen.findByRole('button', { name: 'aiChat.openTooltip' })
    fireEvent.click(trigger)

    expect(screen.getByText('aiChat.emptyToolHint:JSON Formatter')).toBeInTheDocument()

    const input = screen.getByPlaceholderText('aiChat.placeholder')
    fireEvent.change(input, { target: { value: 'Explain JSON' } })
    fireEvent.click(screen.getByRole('button', { name: 'aiChat.send' }))

    await waitFor(() =>
      expect(aiApi.streamComplete).toHaveBeenCalledWith(
        'Explain JSON',
        expect.stringContaining('JSON Formatter'),
        1,
        expect.any(Object),
        expect.any(AbortSignal),
      ),
    )

    expect(await screen.findByText('DevForge')).toBeInTheDocument()
    expect(screen.getByText('gemini: gemini-3.5-flash-lite')).toBeInTheDocument()
    expect(sessionStorage.getItem('devforge:ai-chat:10')).toContain('Explain JSON')

    fireEvent.click(screen.getByRole('button', { name: 'aiChat.clear' }))
    expect(screen.queryByText('Explain JSON')).not.toBeInTheDocument()
    expect(sessionStorage.getItem('devforge:ai-chat:10')).toBe('[]')
  })

  it('reloads connections when AI_CONNECTIONS_UPDATED_EVENT is dispatched', async () => {
    vi.mocked(aiApi.listConnections)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([makeConnection({ id: 2, label: 'OpenAI' })])

    render(<FloatingAiChat userId={11} />)
    await waitFor(() => expect(aiApi.listConnections).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('button', { name: 'aiChat.openTooltip' })).not.toBeInTheDocument()

    notifyAiConnectionsUpdated()

    expect(await screen.findByRole('button', { name: 'aiChat.openTooltip' })).toBeInTheDocument()
  })
})
