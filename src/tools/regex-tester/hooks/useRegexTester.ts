import { useContext, useEffect, useMemo, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { REGEX_PRESETS, type RegexPreset } from '../configs/regexPresets'
import { regexPresetApi } from '../services/regexPresetApi'
import type { RegexExecutionResult } from '../types/regex'
import { loadCustomPresets, saveCustomPresets, upsertCustomPreset } from '../utils/customPresetsStorage'
import { executeRegex, runRegexBatch, splitWithRegex } from '../utils/regex'

export function useRegexTester() {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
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
  const [guestPresets, setGuestPresets] = useState<RegexPreset[]>(() => loadCustomPresets())
  const [cloudPresets, setCloudPresets] = useState<RegexPreset[]>([])

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void regexPresetApi
      .list()
      .then((remote) => {
        if (active) setCloudPresets(remote)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated])

  const customPresets = isAuthenticated ? cloudPresets : guestPresets
  const allPresets = useMemo(() => [...customPresets, ...REGEX_PRESETS], [customPresets])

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
  const splitParts = useMemo(() => splitWithRegex(pattern, activeFlags, testString), [pattern, activeFlags, testString])
  const batchResults = useMemo(() => runRegexBatch(pattern, activeFlags, batchInput), [pattern, activeFlags, batchInput])

  const handleSelectPreset = (presetId: string) => {
    const preset = allPresets.find((p) => p.id === presetId)
    if (!preset) return
    setPattern(preset.pattern)
    setFlagG(preset.flags.includes('g'))
    setFlagI(preset.flags.includes('i'))
    setFlagM(preset.flags.includes('m'))
    setFlagS(preset.flags.includes('s'))
    setFlagU(preset.flags.includes('u'))
    setTestString(preset.sampleText)
  }

  const saveCustomPreset = (payload: Omit<RegexPreset, 'id' | 'isCustom'> & { id?: string }) => {
    if (isAuthenticated) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void regexPresetApi.save({ ...payload, id: numericId }).then((saved) => {
        setCloudPresets((prev) => {
          const exists = prev.some((p) => p.id === saved.id)
          return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
        })
      })
      return
    }
    const { presets } = upsertCustomPreset(guestPresets, payload)
    setGuestPresets(presets)
    saveCustomPresets(presets)
  }

  const deleteCustomPreset = (presetId: string) => {
    if (isAuthenticated && /^\d+$/.test(presetId)) {
      void regexPresetApi.remove(Number(presetId))
      setCloudPresets((prev) => prev.filter((p) => p.id !== presetId))
      return
    }
    const next = guestPresets.filter((p) => p.id !== presetId)
    setGuestPresets(next)
    saveCustomPresets(next)
  }

  return {
    pattern, setPattern, flagG, setFlagG, flagI, setFlagI, flagM, setFlagM, flagS, setFlagS, flagU, setFlagU,
    testString, setTestString, replacePattern, setReplacePattern, batchInput, setBatchInput,
    cheatSheetOpen, setCheatSheetOpen, builderModalOpen, setBuilderModalOpen,
    activeFlags, executionResult, splitParts, batchResults,
    allPresets, syncMode: isAuthenticated ? ('cloud' as const) : ('local' as const),
    handleSelectPreset, saveCustomPreset, deleteCustomPreset,
    handleClear: () => { setPattern(''); setTestString(''); setBatchInput('') },
  }
}
