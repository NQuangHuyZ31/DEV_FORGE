import { describe, it, expect, vi } from 'vitest'
import { DEFAULT_TOOL_PATH, buildToolRoutes, toolRouteModules } from '../routes'
import { toolsRegistry } from '../registry'

describe('Frontend Tool Route Registration', () => {
  it('registers all 10 tools with unique IDs and leading-slash paths', () => {
    expect(toolRouteModules).toHaveLength(10)
    expect(toolsRegistry).toHaveLength(10)

    const ids = new Set(toolsRegistry.map((t) => t.id))
    const paths = new Set(toolsRegistry.map((t) => t.path))

    expect(ids.size).toBe(10)
    expect(paths.size).toBe(10)
    for (const tool of toolsRegistry) {
      expect(tool.path.startsWith('/')).toBe(true)
    }
  })

  it('builds react-router-dom RouteObject list with default redirect and wildcard fallback', () => {
    const routes = buildToolRoutes({
      onSelectTool: vi.fn(),
      onLoadIntoClient: vi.fn(),
    })

    const routePaths = routes.map((r) => r.path)
    expect(routePaths[0]).toBe('/')
    expect(routePaths[routePaths.length - 1]).toBe('*')
    expect(DEFAULT_TOOL_PATH).toBe('/json-formatter')

    for (const tool of toolsRegistry) {
      expect(routePaths).toContain(tool.path)
    }
  })
})
