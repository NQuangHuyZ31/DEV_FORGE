import { useMemo, useState } from 'react'
import { REGEX_PRESETS } from '../configs/regexPresets'
import type { RegexExecutionResult } from '../types/regex'
import { executeRegex, runRegexBatch, splitWithRegex } from '../utils/regex'

export function useRegexTester() {
  const [pattern, setPattern] = useState<string>('\\b([A-Z][a-z]+)\\s+(\\d{4})\\b')
  const [flagG, setFlagG] = useState<boolean>(true)
  const [flagI, setFlagI] = useState<boolean>(false)
  const [flagM, setFlagM] = useState<boolean>(false)
  const [flagS, setFlagS] = useState<boolean>(false)
  const [flagU, setFlagU] = useState<boolean>(true)
  const [testString, setTestString] = useState<string>(
    'DevForge release happened in October 2026. Antigravity was established in January 2024.',
  )
  const [replacePattern, setReplacePattern] = useState<string>('Release: $1 (Year: $2)')
  const [batchInput, setBatchInput] = useState<string>('October 2026\nJanuary 2024\nno match here')
  const [cheatSheetOpen, setCheatSheetOpen] = useState<boolean>(false)
  const [builderModalOpen, setBuilderModalOpen] = useState<boolean>(false)

  const activeFlags = useMemo(() => {
    let f = ''
    if (flagG) f += 'g'
    if (flagI) f += 'i'
    if (flagM) f += 'm'
    if (flagS) f += 's'
    if (flagU) f += 'u'
    return f
  }, [flagG, flagI, flagM, flagS, flagU])

  const executionResult: RegexExecutionResult = useMemo(
    () => executeRegex(pattern, activeFlags, testString, replacePattern),
    [pattern, activeFlags, testString, replacePattern],
  )

  const splitParts = useMemo(
    () => splitWithRegex(pattern, activeFlags, testString),
    [pattern, activeFlags, testString],
  )

  const batchResults = useMemo(
    () => runRegexBatch(pattern, activeFlags, batchInput),
    [pattern, activeFlags, batchInput],
  )

  const handleSelectPreset = (presetId: string) => {
    const preset = REGEX_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setPattern(preset.pattern)
    setFlagG(preset.flags.includes('g'))
    setFlagI(preset.flags.includes('i'))
    setFlagM(preset.flags.includes('m'))
    setFlagS(preset.flags.includes('s'))
    setFlagU(preset.flags.includes('u'))
    setTestString(preset.sampleText)
  }

  const handleClear = () => {
    setPattern('')
    setTestString('')
    setBatchInput('')
  }

  return {
    pattern,
    setPattern,
    flagG,
    setFlagG,
    flagI,
    setFlagI,
    flagM,
    setFlagM,
    flagS,
    setFlagS,
    flagU,
    setFlagU,
    testString,
    setTestString,
    replacePattern,
    setReplacePattern,
    batchInput,
    setBatchInput,
    cheatSheetOpen,
    setCheatSheetOpen,
    builderModalOpen,
    setBuilderModalOpen,
    activeFlags,
    executionResult,
    splitParts,
    batchResults,
    handleSelectPreset,
    handleClear,
  }
}
