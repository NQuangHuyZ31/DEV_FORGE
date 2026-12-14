import type { BuilderAnchor, BuilderBlockKind, BuilderGroupWrap, BuilderQuantifier } from '../types/regex'

export const BUILDER_KIND_OPTIONS: Array<{ value: BuilderBlockKind; label: string }> = [
  { value: 'digits', label: 'Digits (0-9) — \\d' },
  { value: 'lowercase', label: 'Lowercase (a-z)' },
  { value: 'uppercase', label: 'Uppercase (A-Z)' },
  { value: 'letters', label: 'Letters (a-z, A-Z)' },
  { value: 'alphanumeric', label: 'Alphanumeric (a-z, A-Z, 0-9)' },
  { value: 'words', label: 'Word char — \\w' },
  { value: 'whitespace', label: 'Whitespace — \\s' },
  { value: 'any', label: 'Any char — .' },
  { value: 'literal', label: 'Exact literal text' },
  { value: 'charClass', label: 'Custom class [...]' },
  { value: 'alternation', label: 'OR choices (a|b|c)' },
]

export const BUILDER_QUANTIFIER_OPTIONS: Array<{ value: BuilderQuantifier; label: string }> = [
  { value: 'one', label: 'Once (1)' },
  { value: 'plus', label: '1 or more (+)' },
  { value: 'star', label: '0 or more (*)' },
  { value: 'optional', label: 'Optional (?)' },
  { value: 'exact', label: 'Exact {n}' },
  { value: 'range', label: 'Range {min,max}' },
  { value: 'min', label: 'At least {min,}' },
]

export const BUILDER_GROUP_OPTIONS: Array<{ value: BuilderGroupWrap; label: string }> = [
  { value: 'none', label: 'No group' },
  { value: 'capture', label: 'Capture (...)' },
  { value: 'nonCapture', label: 'Non-capture (?:...)' },
  { value: 'named', label: 'Named (?<name>...)' },
]

export const BUILDER_ANCHOR_OPTIONS: Array<{ value: BuilderAnchor; label: string }> = [
  { value: 'anywhere', label: 'Anywhere in string' },
  { value: 'start', label: 'Start of string (^)' },
  { value: 'end', label: 'End of string ($)' },
  { value: 'exact', label: 'Whole string (^...$)' },
  { value: 'wordBoundary', label: 'Word boundary (\\b...\\b)' },
]
