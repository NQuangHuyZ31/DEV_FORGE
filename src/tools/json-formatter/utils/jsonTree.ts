export type JsonValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null'

export interface JsonTreeNode {
  key: string
  title: string
  label: string
  path: string
  valueType: JsonValueType
  preview: string
  children?: JsonTreeNode[]
}

export interface JsonTreeBuildResult {
  tree: JsonTreeNode[]
  error?: string
}

export interface JsonTreeFilterResult {
  filtered: JsonTreeNode[]
  expandedKeys: string[]
}

const IDENTIFIER_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function appendObjectPath(basePath: string, key: string): string {
  if (IDENTIFIER_REGEX.test(key)) {
    return `${basePath}.${key}`
  }
  const escaped = key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `${basePath}["${escaped}"]`
}

function getValueType(value: unknown): JsonValueType {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  switch (typeof value) {
    case 'object':
      return 'object'
    case 'string':
      return 'string'
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    default:
      return 'null'
  }
}

function buildNode(label: string, value: unknown, path: string): JsonTreeNode {
  const valueType = getValueType(value)

  if (valueType === 'object' && value !== null) {
    const entries = Object.entries(value as Record<string, unknown>)
    const children = entries.map(([k, v]) => buildNode(k, v, appendObjectPath(path, k)))
    const preview = `{${entries.length} ${entries.length === 1 ? 'key' : 'keys'}}`
    return {
      key: path,
      title: `${label}: ${preview}`,
      label,
      path,
      valueType,
      preview,
      children,
    }
  }

  if (valueType === 'array') {
    const items = value as unknown[]
    const children = items.map((item, idx) => buildNode(`[${idx}]`, item, `${path}[${idx}]`))
    const preview = `[${items.length} ${items.length === 1 ? 'item' : 'items'}]`
    return {
      key: path,
      title: `${label}: ${preview}`,
      label,
      path,
      valueType,
      preview,
      children,
    }
  }

  const preview = valueType === 'string' ? JSON.stringify(value) : String(value)
  return {
    key: path,
    title: `${label}: ${preview}`,
    label,
    path,
    valueType,
    preview,
  }
}

export function buildJsonTree(rawJson: string): JsonTreeBuildResult {
  if (!rawJson || rawJson.trim() === '') {
    return { tree: [] }
  }

  try {
    const parsed: unknown = JSON.parse(rawJson)
    return { tree: [buildNode('$', parsed, '$')] }
  } catch (err: unknown) {
    return {
      tree: [],
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

export function collectExpandableKeys(nodes: JsonTreeNode[], maxDepth = 2, depth = 0): string[] {
  if (depth >= maxDepth) return []

  const keys: string[] = []
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      keys.push(node.key)
      keys.push(...collectExpandableKeys(node.children, maxDepth, depth + 1))
    }
  }
  return keys
}

export function filterJsonTree(nodes: JsonTreeNode[], query: string): JsonTreeFilterResult {
  const trimmed = query.trim().toLowerCase()
  if (!trimmed) {
    return { filtered: nodes, expandedKeys: collectExpandableKeys(nodes) }
  }

  const expandedSet = new Set<string>()

  const visit = (node: JsonTreeNode): JsonTreeNode | null => {
    const selfMatch =
      node.label.toLowerCase().includes(trimmed) ||
      node.preview.toLowerCase().includes(trimmed) ||
      node.path.toLowerCase().includes(trimmed)

    if (!node.children || node.children.length === 0) {
      return selfMatch ? node : null
    }

    const matchedChildren = node.children
      .map((child) => visit(child))
      .filter((child): child is JsonTreeNode => child !== null)

    if (matchedChildren.length > 0) {
      expandedSet.add(node.key)
      return { ...node, children: matchedChildren }
    }

    if (selfMatch) {
      return node
    }

    return null
  }

  const filtered = nodes
    .map((node) => visit(node))
    .filter((node): node is JsonTreeNode => node !== null)

  return {
    filtered,
    expandedKeys: Array.from(expandedSet),
  }
}
