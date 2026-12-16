import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { revokeObjectUrl } from '../utils/memoryHelpers'

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}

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
