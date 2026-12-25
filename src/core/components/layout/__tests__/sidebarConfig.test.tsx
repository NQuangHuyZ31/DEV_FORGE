// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { buildSidebarBlocks, buildSidebarGroupItems } from '../sidebarConfig'
import type { ToolMetadata } from '@/core/types/tools'

const MOCK_TOOLS: ToolMetadata[] = [
  {
    id: 'json-formatter',
    path: '/json-formatter',
    code: 'F-01',
    name: 'JSON Formatter',
    shortName: 'JSON Formatter',
    description: 'Format JSON',
    category: 'data',
    icon: 'CodeOutlined',
    tags: ['json'],
    badge: 'Core',
    children: [{ key: '/json-formatter/format', label: 'Format & Tree', path: '/json-formatter/format' }],
  },
  {
    id: 'integrations',
    path: '/integrations',
    code: 'I-01',
    name: 'Integrations & GitHub Cockpit',
    shortName: 'Integrations',
    description: 'GitHub integrations',
    category: 'integrations',
    icon: 'GithubOutlined',
    tags: ['github'],
    badge: 'New',
    requiresAuth: true,
  },
  {
    id: 'notes',
    path: '/notes',
    code: 'F-16',
    name: 'Notes',
    shortName: 'Notes',
    description: 'Markdown notes',
    category: 'workspace',
    icon: 'FileTextOutlined',
    tags: ['notes'],
    badge: 'Beta',
  },
]

describe('buildSidebarGroupItems', () => {
  afterEach(() => {
    cleanup()
  })

  it('hides New and internal code badges, keeps Beta badge, and reserves right padding', () => {
    const groups = buildSidebarGroupItems('DATA UTILITIES', MOCK_TOOLS, 'blue', false)
    const items = (groups[0] as { children?: Array<{ key: string; label: React.ReactNode }> })?.children ?? []
    expect(items).toHaveLength(3)

    render(
      <div>
        {items.map((item) => (
          <div key={item.key}>{item.label}</div>
        ))}
      </div>,
    )

    expect(screen.queryByText('F-01')).toBeNull()
    expect(screen.queryByText('F-16')).toBeNull()
    expect(screen.queryByText('Core')).toBeNull()
    expect(screen.queryByText('New')).toBeNull()

    const betaBadge = screen.getByText('Beta')
    expect(betaBadge.closest('div.group')?.className).toContain('pr-[18px]')
    expect(screen.getByText('JSON Formatter').closest('div.group')?.className).toContain('pr-0')
    expect(screen.getByText('JSON Formatter').className).toContain('truncate')
  })

  it('hides highlight badges and lock icons when sidebar is collapsed', () => {
    const groups = buildSidebarGroupItems('DATA UTILITIES', MOCK_TOOLS, 'blue', true)
    const items = (groups[0] as { children?: Array<{ key: string; label: React.ReactNode }> })?.children ?? []

    render(
      <div>
        {items.map((item) => (
          <div key={item.key}>{item.label}</div>
        ))}
      </div>,
    )

    expect(screen.queryByText('Beta')).toBeNull()
    expect(screen.queryByLabelText('Sign in required')).toBeNull()
  })

  it('shows lock icon for requiresAuth tools only when unauthenticated', () => {
    const guestGroups = buildSidebarGroupItems('INT', [MOCK_TOOLS[1]], 'magenta', false, undefined, false)
    const guestItems = (guestGroups[0] as { children?: Array<{ key: string; label: React.ReactNode }> })?.children ?? []
    const { rerender } = render(<div>{guestItems.map((i) => <div key={i.key}>{i.label}</div>)}</div>)
    expect(screen.getByLabelText('Sign in required')).toBeTruthy()

    const authGroups = buildSidebarGroupItems('INT', [MOCK_TOOLS[1]], 'magenta', false, undefined, true)
    const authItems = (authGroups[0] as { children?: Array<{ key: string; label: React.ReactNode }> })?.children ?? []
    rerender(<div>{authItems.map((i) => <div key={i.key}>{i.label}</div>)}</div>)
    expect(screen.queryByLabelText('Sign in required')).toBeNull()
  })

  it('invokes onTogglePin when clicking the pin button', () => {
    const onTogglePin = vi.fn()
    const groups = buildSidebarGroupItems('DATA', [MOCK_TOOLS[0]], 'blue', false, undefined, false, {
      pinnedIds: [],
      onTogglePin,
    })
    const items = (groups[0] as { children?: Array<{ key: string; label: React.ReactNode }> })?.children ?? []
    render(<div>{items.map((i) => <div key={i.key}>{i.label}</div>)}</div>)

    fireEvent.click(screen.getByRole('button', { name: 'Pin tool' }))
    expect(onTogglePin).toHaveBeenCalledWith('json-formatter')
  })

  it('splits tools into separate non-empty category blocks in configured order', () => {
    const blocks = buildSidebarBlocks(MOCK_TOOLS, false)
    expect(blocks.map((b) => b.category)).toEqual(['data', 'integrations', 'workspace'])
    expect(blocks.map((b) => b.label)).toEqual(['DATA & ENCODING', 'INTEGRATIONS', 'MEDIA & NOTES'])
  })

  it('hides requiresAuth submenus when unauthenticated and shows them when authenticated', () => {
    const toolsWithAuthSubmenu: ToolMetadata[] = [
      {
        ...MOCK_TOOLS[0],
        children: [
          { key: 'public', label: 'Public', path: '/json-formatter' },
          { key: 'saved', label: 'Saved Images', path: '/json-formatter/saved', requiresAuth: true },
        ],
      },
    ]

    const guestItems =
      (buildSidebarGroupItems('DATA', toolsWithAuthSubmenu, 'blue', false, undefined, false)[0] as {
        children?: Array<{ children?: Array<{ label: string }> }>
      })?.children ?? []
    expect(guestItems[0]?.children?.map((c) => c.label) ?? []).toEqual(['Public'])

    const authItems =
      (buildSidebarGroupItems('DATA', toolsWithAuthSubmenu, 'blue', false, undefined, true)[0] as {
        children?: Array<{ children?: Array<{ label: string }> }>
      })?.children ?? []
    expect(authItems[0]?.children?.map((c) => c.label) ?? []).toEqual(['Public', 'Saved Images'])
  })
})
