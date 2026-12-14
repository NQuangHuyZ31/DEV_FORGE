import type { RegexCodeLang, RegexTokenExplanation } from '../types/regex'

const ESCAPE_MAP: Record<string, string> = {
  '\\d': 'Digit character (0-9)',
  '\\D': 'Non-digit character',
  '\\w': 'Word character (letters, digits, underscore)',
  '\\W': 'Non-word character',
  '\\s': 'Whitespace character (space, tab, newline)',
  '\\S': 'Non-whitespace character',
  '\\b': 'Word boundary',
  '\\B': 'Non-word boundary',
  '\\n': 'Newline character',
  '\\t': 'Tab character',
}

const ANCHOR_MAP: Record<string, string> = {
  '^': 'Start of string (or line with /m flag)',
  '$': 'End of string (or line with /m flag)',
  '.': 'Any single character (except newline unless /s flag)',
}

export function explainRegex(pattern: string): RegexTokenExplanation[] {
  if (!pattern) return []
  const tokens: RegexTokenExplanation[] = []
  let i = 0

  while (i < pattern.length) {
    const ch = pattern[i]
    if (ch === '\\' && i + 1 < pattern.length) {
      const pair = pattern.slice(i, i + 2)
      tokens.push({ token: pair, kind: 'escape', description: ESCAPE_MAP[pair] ?? `Escaped literal "${pattern[i + 1]}"` })
      i += 2
    } else if (ch === '[') {
      let end = i + 1
      while (end < pattern.length && !(pattern[end] === ']' && pattern[end - 1] !== '\\')) end++
      const cls = pattern.slice(i, Math.min(end + 1, pattern.length))
      const negated = cls.startsWith('[^')
      tokens.push({ token: cls, kind: 'charClass', description: negated ? `Any character NOT in ${cls}` : `Any character matching ${cls}` })
      i = end + 1
    } else if (ch === '(') {
      const head = pattern.slice(i, i + 4)
      let desc = 'Capturing group'
      if (head.startsWith('(?:')) desc = 'Non-capturing group'
      else if (head.startsWith('(?=')) desc = 'Positive lookahead'
      else if (head.startsWith('(?!')) desc = 'Negative lookahead'
      else if (head.startsWith('(?<=')) desc = 'Positive lookbehind'
      else if (head.startsWith('(?<!')) desc = 'Negative lookbehind'
      else if (head.startsWith('(?<')) desc = 'Named capturing group'
      tokens.push({ token: '(', kind: 'group', description: `${desc} start` })
      i += 1
    } else if (ch === ')') {
      tokens.push({ token: ')', kind: 'group', description: 'Group end' })
      i += 1
    } else if (ch === '{') {
      const end = pattern.indexOf('}', i)
      if (end !== -1) {
        const q = pattern.slice(i, end + 1)
        tokens.push({ token: q, kind: 'quantifier', description: `Repeat quantifier ${q}` })
        i = end + 1
      } else {
        tokens.push({ token: ch, kind: 'literal', description: 'Literal "{"' })
        i += 1
      }
    } else if (ch === '*' || ch === '+' || ch === '?') {
      const lazy = pattern[i + 1] === '?'
      const tok = lazy ? `${ch}?` : ch
      const base = ch === '*' ? '0 or more times' : ch === '+' ? '1 or more times' : '0 or 1 time (optional)'
      tokens.push({ token: tok, kind: 'quantifier', description: lazy ? `${base} (lazy)` : `${base} (greedy)` })
      i += lazy ? 2 : 1
    } else if (ch === '|') {
      tokens.push({ token: '|', kind: 'alternation', description: 'OR alternation between branches' })
      i += 1
    } else if (ANCHOR_MAP[ch]) {
      tokens.push({ token: ch, kind: 'anchor', description: ANCHOR_MAP[ch] })
      i += 1
    } else {
      tokens.push({ token: ch, kind: 'literal', description: `Literal character "${ch}"` })
      i += 1
    }
  }
  return tokens
}

export function generateRegexSnippet(lang: RegexCodeLang, pattern: string, flags: string, sample: string): string {
  const safeSample = sample.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')
  if (lang === 'typescript') {
    const escaped = pattern.replace(/(?<!\\)\//g, '\\/')
    return `const regex = /${escaped || '(?:)'}/${flags};\nconst input = '${safeSample}';\nconst matches = [...input.matchAll(new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g'))];\nconsole.log(matches.map((m) => m[0]));`
  }
  if (lang === 'php') {
    const phpDelim = pattern.replace(/~/g, '\\~').replace(/'/g, "\\'")
    const phpFlags = flags.replace(/g/g, '')
    return `$pattern = '~${phpDelim}~${phpFlags}';\n$input = '${safeSample}';\npreg_match_all($pattern, $input, $matches);\nprint_r($matches[0]);`
  }
  if (lang === 'python') {
    const pyFlags = [flags.includes('i') ? 're.IGNORECASE' : '', flags.includes('m') ? 're.MULTILINE' : '', flags.includes('s') ? 're.DOTALL' : ''].filter(Boolean).join(' | ') || '0'
    return `import re\n\npattern = re.compile(r"${pattern.replace(/"/g, '\\"')}", ${pyFlags})\ntext = '${safeSample}'\nprint(pattern.findall(text))`
  }
  const goPrefix = [flags.includes('i') ? 'i' : '', flags.includes('m') ? 'm' : '', flags.includes('s') ? 's' : ''].filter(Boolean).join('')
  const goPattern = goPrefix ? `(?${goPrefix})${pattern}` : pattern
  return `package main\n\nimport (\n\t"fmt"\n\t"regexp"\n)\n\nfunc main() {\n\tre := regexp.MustCompile(\`${goPattern.replace(/`/g, '` + "`" + `')}\`)\n\tfmt.Println(re.FindAllString("${sample.replace(/"/g, '\\"').replace(/\n/g, '\\n')}", -1))\n}`
}
