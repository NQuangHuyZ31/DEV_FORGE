import { useState } from 'react'
import { generateIdBatch, type IdType } from '@/tools/uuid/utils/uuid'

export function useUuidGenerator() {
  const [idType, setIdType] = useState<IdType>('v4')
  const [count, setCount] = useState<number>(5)
  const [uppercase, setUppercase] = useState<boolean>(false)
  const [hyphens, setHyphens] = useState<boolean>(true)
  const [nanoLength, setNanoLength] = useState<number>(21)
  const [uuids, setUuids] = useState<string[]>(() =>
    generateIdBatch(5, 'v4', { uppercase: false, hyphens: true, nanoLength: 21 }),
  )

  const handleGenerate = (
    override?: Partial<{ type: IdType; count: number; uppercase: boolean; hyphens: boolean; nanoLength: number }>,
  ) => {
    const nextType = override?.type ?? idType
    const nextCount = override?.count ?? count
    const nextUpper = override?.uppercase ?? uppercase
    const nextHyphens = override?.hyphens ?? hyphens
    const nextNanoLen = override?.nanoLength ?? nanoLength
    setUuids(generateIdBatch(nextCount, nextType, { uppercase: nextUpper, hyphens: nextHyphens, nanoLength: nextNanoLen }))
  }

  const handleTypeChange = (nextType: IdType) => {
    setIdType(nextType)
    handleGenerate({ type: nextType })
  }

  const handleCountChange = (val: number | null) => {
    if (val) {
      setCount(val)
      handleGenerate({ count: val })
    }
  }

  const handleUppercaseChange = (checked: boolean) => {
    setUppercase(checked)
    handleGenerate({ uppercase: checked })
  }

  const handleHyphensChange = (checked: boolean) => {
    setHyphens(checked)
    handleGenerate({ hyphens: checked })
  }

  const handleNanoLengthChange = (val: number | null) => {
    if (val) {
      setNanoLength(val)
      handleGenerate({ nanoLength: val })
    }
  }

  return {
    idType,
    count,
    uppercase,
    hyphens,
    nanoLength,
    uuids,
    allUuidsText: uuids.join('\n'),
    handleGenerate,
    handleTypeChange,
    handleCountChange,
    handleUppercaseChange,
    handleHyphensChange,
    handleNanoLengthChange,
  }
}
