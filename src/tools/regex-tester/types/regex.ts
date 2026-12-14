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
