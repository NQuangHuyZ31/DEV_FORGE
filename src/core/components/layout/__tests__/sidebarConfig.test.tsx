// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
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
    badge: 'F-01',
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
    badge: 'F-16',
  },
]

describe('buildSidebarGroupItems', () => {
  afterEach(() => {
    cleanup()
  })

  it('reserves right padding on labelNode so submenu chevron does not overlap tool badges', () => {
    const groups = buildSidebarGroupItems('DATA UTILITIES', MOCK_TOOLS, 'blue', false)
    const items = groups[0]?.children ?? []
    expect(items).toHaveLength(3)

    render(
      <div>
        {items.map((item) => (
          <div key={item.key}>{item.label}</div>
        ))}
      </div>,
    )

    const badge = screen.getByText('F-01')
    const wrapper = badge.closest('div')
    expect(wrapper?.className).toContain('pr-6')
    expect(badge.className).toContain('shrink-0')
    expect(screen.getByText('JSON Formatter').className).toContain('truncate')
  })

  it('hides tool badges when sidebar is collapsed', () => {
    const groups = buildSidebarGroupItems('DATA UTILITIES', MOCK_TOOLS, 'blue', true)
    const items = groups[0]?.children ?? []

    render(
      <div>
        {items.map((item) => (
          <div key={item.key}>{item.label}</div>
        ))}
      </div>,
    )

    expect(screen.queryByText('F-01')).toBeNull()
    expect(screen.queryByText('F-16')).toBeNull()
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

    const guestItems = buildSidebarGroupItems('DATA', toolsWithAuthSubmenu, 'blue', false, undefined, false)[0]?.children ?? []
    const guestSubLabels = (guestItems[0] as { children?: Array<{ label: string }> })?.children?.map((c) => c.label) ?? []
    expect(guestSubLabels).toEqual(['Public'])

    const authItems = buildSidebarGroupItems('DATA', toolsWithAuthSubmenu, 'blue', false, undefined, true)[0]?.children ?? []
    const authSubLabels = (authItems[0] as { children?: Array<{ label: string }> })?.children?.map((c) => c.label) ?? []
    expect(authSubLabels).toEqual(['Public', 'Saved Images'])
  })
})
