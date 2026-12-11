import { useState } from 'react'
import { generateUuids } from '@/tools/uuid/utils/uuid'

export function useUuidGenerator() {
  const [count, setCount] = useState<number>(5)
  const [uppercase, setUppercase] = useState<boolean>(false)
  const [hyphens, setHyphens] = useState<boolean>(true)
  const [uuids, setUuids] = useState<string[]>(() =>
    generateUuids(5, { uppercase: false, hyphens: true })
  )

  const handleGenerate = (customCount?: number, isUpper?: boolean, withHyphens?: boolean) => {
    const c = customCount ?? count
    const u = isUpper ?? uppercase
    const h = withHyphens ?? hyphens
    setUuids(generateUuids(c, { uppercase: u, hyphens: h }))
  }

  const handleCountChange = (val: number | null) => {
    if (val) {
      setCount(val)
      handleGenerate(val)
    }
  }

  const handleUppercaseChange = (checked: boolean) => {
    setUppercase(checked)
    handleGenerate(count, checked, hyphens)
  }

  const handleHyphensChange = (checked: boolean) => {
    setHyphens(checked)
    handleGenerate(count, uppercase, checked)
  }

  return {
    count,
    uppercase,
    hyphens,
    uuids,
    allUuidsText: uuids.join('\n'),
    handleGenerate,
    handleCountChange,
    handleUppercaseChange,
    handleHyphensChange,
  }
}
