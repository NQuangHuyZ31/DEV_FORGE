export interface RegexMatchItem {
  index: number
  match: string
  groups: string[]
  namedGroups?: Record<string, string>
}

export interface RegexExecutionResult {
  isValid: boolean
  error?: string
  matches: RegexMatchItem[]
  matchCount: number
  replacedOutput?: string
}

export interface RegexBatchLineResult {
  lineNumber: number
  text: string
  matched: boolean
  matchCount: number
}

export interface RegexTokenExplanation {
  token: string
  kind: 'anchor' | 'escape' | 'charClass' | 'group' | 'quantifier' | 'alternation' | 'literal'
  description: string
}

export type RegexCodeLang = 'typescript' | 'php' | 'python' | 'go'

export type BuilderBlockKind =
  | 'digits'
  | 'lowercase'
  | 'uppercase'
  | 'letters'
  | 'alphanumeric'
  | 'words'
  | 'whitespace'
  | 'any'
  | 'literal'
  | 'charClass'
  | 'alternation'

export type BuilderQuantifier = 'one' | 'plus' | 'star' | 'optional' | 'exact' | 'range' | 'min'

export type BuilderGroupWrap = 'none' | 'capture' | 'nonCapture' | 'named'

export type BuilderAnchor = 'anywhere' | 'start' | 'end' | 'exact' | 'wordBoundary'

export interface RegexBuilderBlock {
  id: string
  kind: BuilderBlockKind
  value?: string
  negated?: boolean
  quantifier: BuilderQuantifier
  min?: number
  max?: number
  lazy?: boolean
  group: BuilderGroupWrap
  groupName?: string
}

