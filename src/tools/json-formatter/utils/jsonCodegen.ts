export type CodegenTarget = 'typescript' | 'zod' | 'php'

export interface CodegenResult {
  success: boolean
  code: string
  error?: string
}

function toPascalCase(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9]+/g, ' ').trim()
  if (!cleaned) return 'RootDto'
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

function toCamelCase(name: string): string {
  const pascal = toPascalCase(name)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

function sanitizeTsKey(key: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key)
}

function generateTs(value: unknown, rootName: string): string {
  const blocks: string[] = []
  const seen = new Set<string>()

  const inferType = (val: unknown, hint: string): string => {
    if (val === null) return 'null'
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]'
      const itemTypes = Array.from(new Set(val.map((item) => inferType(item, `${hint}Item`))))
      return itemTypes.length === 1 ? `${itemTypes[0]}[]` : `(${itemTypes.join(' | ')})[]`
    }
    if (typeof val === 'object') {
      const ifaceName = toPascalCase(hint)
      if (!seen.has(ifaceName)) {
        seen.add(ifaceName)
        const lines = Object.entries(val as Record<string, unknown>).map(
          ([k, v]) => `  ${sanitizeTsKey(k)}: ${inferType(v, k)}`,
        )
        blocks.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`)
      }
      return ifaceName
    }
    return typeof val
  }

  const rootType = inferType(value, rootName)
  if (blocks.length === 0) {
    return `export type ${toPascalCase(rootName)} = ${rootType}`
  }
  return blocks.reverse().join('\n\n')
}

function generateZod(value: unknown, rootName: string): string {
  const inferZod = (val: unknown): string => {
    if (val === null) return 'z.null()'
    if (Array.isArray(val)) {
      if (val.length === 0) return 'z.array(z.unknown())'
      const itemSchemas = Array.from(new Set(val.map((item) => inferZod(item))))
      const inner = itemSchemas.length === 1 ? itemSchemas[0] : `z.union([${itemSchemas.join(', ')}])`
      return `z.array(${inner})`
    }
    if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>).map(
        ([k, v]) => `  ${sanitizeTsKey(k)}: ${inferZod(v)},`,
      )
      return `z.object({\n${entries.join('\n')}\n})`
    }
    switch (typeof val) {
      case 'string':
        return 'z.string()'
      case 'number':
        return Number.isInteger(val) ? 'z.number().int()' : 'z.number()'
      case 'boolean':
        return 'z.boolean()'
      default:
        return 'z.unknown()'
    }
  }

  return `import { z } from 'zod'\n\nexport const ${toPascalCase(rootName)}Schema = ${inferZod(value)}\n\nexport type ${toPascalCase(rootName)} = z.infer<typeof ${toPascalCase(rootName)}Schema>`
}

function generatePhp(value: unknown, rootName: string): string {
  const classes: string[] = []
  const seen = new Set<string>()

  const inferPhpType = (val: unknown, hint: string): string => {
    if (val === null) return 'mixed'
    if (Array.isArray(val)) {
      if (val.length > 0 && typeof val[0] === 'object' && val[0] !== null && !Array.isArray(val[0])) {
        inferPhpType(val[0], `${hint}Item`)
      }
      return 'array'
    }
    if (typeof val === 'object') {
      const className = toPascalCase(hint)
      if (!seen.has(className)) {
        seen.add(className)
        const props = Object.entries(val as Record<string, unknown>).map(
          ([k, v]) => `        public ${inferPhpType(v, k)} $${toCamelCase(k)},`,
        )
        classes.push(
          `final readonly class ${className}\n{\n    public function __construct(\n${props.join('\n')}\n    ) {}\n}`,
        )
      }
      return className
    }
    switch (typeof val) {
      case 'string':
        return 'string'
      case 'number':
        return Number.isInteger(val) ? 'int' : 'float'
      case 'boolean':
        return 'bool'
      default:
        return 'mixed'
    }
  }

  inferPhpType(value, rootName)
  if (classes.length === 0) {
    return `<?php\n\ndeclare(strict_types=1);\n\n// Root value is a primitive (${typeof value}); wrap in an object to generate a DTO class.`
  }
  return `<?php\n\ndeclare(strict_types=1);\n\n${classes.reverse().join('\n\n')}`
}

export function generateCodeFromJson(
  rawJson: string,
  target: CodegenTarget,
  rootName = 'RootDto',
): CodegenResult {
  if (!rawJson.trim()) {
    return { success: false, code: '', error: 'Empty JSON input.' }
  }

  try {
    const parsed: unknown = JSON.parse(rawJson)
    const safeName = toPascalCase(rootName)
    const code =
      target === 'typescript'
        ? generateTs(parsed, safeName)
        : target === 'zod'
          ? generateZod(parsed, safeName)
          : generatePhp(parsed, safeName)

    return { success: true, code }
  } catch (err: unknown) {
    return {
      success: false,
      code: '',
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
