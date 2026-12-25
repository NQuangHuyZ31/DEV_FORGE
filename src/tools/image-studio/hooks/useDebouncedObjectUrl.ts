import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { revokeObjectUrl } from '../utils/memoryHelpers'

export { useDebouncedValue } from '@/core/hooks/useDebouncedValue'

export function useManagedSrcUrl(initialFile?: File) {
  const [localUrl, setLocalUrl] = useState('')
  const localUrlRef = useRef('')

  const initialUrl = useMemo(() => (initialFile ? URL.createObjectURL(initialFile) : ''), [initialFile])
  useEffect(() => () => revokeObjectUrl(initialUrl), [initialUrl])
  useEffect(() => () => revokeObjectUrl(localUrlRef.current), [])

  const setFromFile = useCallback((file: File) => {
    const nextUrl = URL.createObjectURL(file)
    revokeObjectUrl(localUrlRef.current)
    localUrlRef.current = nextUrl
    setLocalUrl(nextUrl)
    return nextUrl
  }, [])

  return {
    srcUrl: localUrl || initialUrl,
    setFromFile,
  }
}
