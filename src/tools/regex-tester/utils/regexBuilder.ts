import type { BuilderAnchor, RegexBuilderBlock } from '../types/regex'

function escapeRegexLiteral(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildBlockCore(block: RegexBuilderBlock): string {
  switch (block.kind) {
    case 'digits':
      return '\\d'
    case 'lowercase':
      return '[a-z]'
    case 'uppercase':
      return '[A-Z]'
    case 'letters':
      return '[a-zA-Z]'
    case 'alphanumeric':
      return '[a-zA-Z0-9]'
    case 'words':
      return '\\w'
    case 'whitespace':
      return '\\s'
    case 'any':
      return '.'
    case 'literal': {
      const escaped = escapeRegexLiteral(block.value ?? '')
      return escaped.length > 1 && block.quantifier !== 'one' && block.group === 'none'
        ? `(?:${escaped})`
        : escaped
    }
    case 'charClass': {
      const inner = (block.value ?? '').replace(/\]/g, '\\]')
      if (!inner) return ''
      return `[${block.negated ? '^' : ''}${inner}]`
    }
    case 'alternation': {
      const parts = (block.value ?? '')
        .split('|')
        .map((p) => escapeRegexLiteral(p.trim()))
        .filter(Boolean)
      return parts.length > 0 ? `(?:${parts.join('|')})` : ''
    }
  }
}

function applyQuantifier(core: string, block: RegexBuilderBlock): string {
  if (!core) return ''
  let q = ''
  const min = Math.max(0, block.min ?? 1)
  const max = Math.max(min, block.max ?? min)

  if (block.quantifier === 'plus') q = '+'
  else if (block.quantifier === 'star') q = '*'
  else if (block.quantifier === 'optional') q = '?'
  else if (block.quantifier === 'exact') q = `{${min}}`
  else if (block.quantifier === 'range') q = `{${min},${max}}`
  else if (block.quantifier === 'min') q = `{${min},}`

  if (!q) return core
  return `${core}${q}${block.lazy ? '?' : ''}`
}

function applyGroupWrap(expr: string, block: RegexBuilderBlock): string {
  if (!expr || block.group === 'none') return expr
  if (block.group === 'capture') return `(${expr})`
  if (block.group === 'nonCapture') return `(?:${expr})`
  const safeName = (block.groupName ?? 'group').replace(/[^a-zA-Z0-9_]/g, '') || 'group'
  return `(?<${safeName}>${expr})`
}

export function buildPatternFromBlocks(blocks: RegexBuilderBlock[], anchor: BuilderAnchor): string {
  const body = blocks
    .map((block) => applyGroupWrap(applyQuantifier(buildBlockCore(block), block), block))
    .join('')

  if (!body) return ''
  if (anchor === 'start') return `^${body}`
  if (anchor === 'end') return `${body}$`
  if (anchor === 'exact') return `^${body}$`
  if (anchor === 'wordBoundary') return `\\b${body}\\b`
  return body
}
