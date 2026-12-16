import { COMMAND_DICTIONARY } from '../configs/devopsPresets'

export interface ChmodState {
  owner: { r: boolean; w: boolean; x: boolean }
  group: { r: boolean; w: boolean; x: boolean }
  public: { r: boolean; w: boolean; x: boolean }
}

function tripleToOctal(t: { r: boolean; w: boolean; x: boolean }): number {
  return (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0)
}

function tripleToSymbolic(t: { r: boolean; w: boolean; x: boolean }): string {
  return `${t.r ? 'r' : '-'}${t.w ? 'w' : '-'}${t.x ? 'x' : '-'}`
}

export function chmodToOctal(state: ChmodState): string {
  return `${tripleToOctal(state.owner)}${tripleToOctal(state.group)}${tripleToOctal(state.public)}`
}

export function chmodToSymbolic(state: ChmodState): string {
  return `${tripleToSymbolic(state.owner)}${tripleToSymbolic(state.group)}${tripleToSymbolic(state.public)}`
}

export function octalToChmod(octal: string): ChmodState | null {
  if (!/^[0-7]{3}$/.test(octal)) return null
  const parse = (digit: number) => ({
    r: (digit & 4) !== 0,
    w: (digit & 2) !== 0,
    x: (digit & 1) !== 0,
  })
  return {
    owner: parse(Number(octal[0])),
    group: parse(Number(octal[1])),
    public: parse(Number(octal[2])),
  }
}

export interface CommandTokenInfo {
  token: string
  explanation: string
}

export function explainLinuxCommand(cmd: string): CommandTokenInfo[] {
  const tokens = cmd.trim().split(/\s+/).filter(Boolean)
  return tokens.map((token, idx) => {
    if (COMMAND_DICTIONARY[token]) {
      return { token, explanation: COMMAND_DICTIONARY[token] }
    }
    if (/^[0-7]{3,4}$/.test(token)) {
      return { token, explanation: `Octal permission mode (${token})` }
    }
    if (token.startsWith('-')) {
      return { token, explanation: 'Command flag / option' }
    }
    if (token.includes('/') || token.includes('.')) {
      return { token, explanation: 'File, directory, or host path' }
    }
    return { token, explanation: idx === 0 ? 'Executable command' : 'Positional argument / target' }
  })
}
