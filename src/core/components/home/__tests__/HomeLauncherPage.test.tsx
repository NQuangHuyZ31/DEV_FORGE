// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HomeLauncherPage } from '../HomeLauncherPage'
import type { ToolMetadata } from '@/core/types/tools'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      (opts?.defaultValue as string | undefined) ?? (opts?.count !== undefined ? `${key}:${String(opts.count)}` : key),
  }),
}))

vi.mock('@/core/hooks/useAuth', () => ({
  useAuth: () => ({ user: null }),
}))

const sampleTools: ToolMetadata[] = [
  {
    id: 'json-formatter',
    path: '/json-formatter',
    code: 'JSON',
    name: 'JSON Formatter',
    shortName: 'JSON',
    description: 'Format and validate JSON payloads.',
    category: 'data',
    icon: 'CodeOutlined',
    tags: ['json', 'format'],
  },
  {
    id: 'ai-hub',
    path: '/ai-hub',
    code: 'AI',
    name: 'AI Hub',
    shortName: 'AI Hub',
    description: 'Manage AI provider keys.',
    category: 'integrations',
    icon: 'RobotOutlined',
    tags: ['ai', 'gemini'],
    requiresAuth: true,
  },
]

describe('HomeLauncherPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders grouped tools, filters by search, and opens first match on Enter', () => {
    const onSelectTool = vi.fn()
    render(<HomeLauncherPage tools={sampleTools} onSelectTool={onSelectTool} />)

    expect(screen.getByText('home.badge:2')).toBeInTheDocument()
    expect(screen.getByText('JSON Formatter')).toBeInTheDocument()
    expect(screen.getByText('AI Hub')).toBeInTheDocument()

    const search = screen.getByPlaceholderText('home.searchPlaceholder:2')
    fireEvent.change(search, { target: { value: 'gemini' } })
    expect(screen.queryByText('JSON Formatter')).not.toBeInTheDocument()
    expect(screen.getByText('AI Hub')).toBeInTheDocument()

    fireEvent.keyDown(search, { key: 'Enter', code: 'Enter' })
    expect(onSelectTool).toHaveBeenCalledWith('ai-hub')
  })

  it('pins favorites and renders recently used tools from localStorage', () => {
    localStorage.setItem('devforge_recent_tools', JSON.stringify(['ai-hub']))
    render(<HomeLauncherPage tools={sampleTools} onSelectTool={vi.fn()} />)

    expect(screen.getByText('home.recent')).toBeInTheDocument()

    const pinButtons = screen.getAllByRole('button', { name: 'home.pin' })
    fireEvent.click(pinButtons[0])

    expect(screen.getByText('home.favorites')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('devforge_pinned_tools:guest') || '[]')).toContain('ai-hub')
  })
})
