import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseAsyncDataOptions<T> {
  enabled?: boolean
  initialData: T
  fetcher: (signal: AbortSignal) => Promise<T>
  deps?: readonly unknown[]
  onError?: (err: unknown) => void
}

/**
 * Shared async data hook with AbortController cancellation and unmount safety.
 */
export function useAsyncData<T>({
  enabled = true,
  initialData,
  fetcher,
  deps = [],
  onError,
}: UseAsyncDataOptions<T>) {
  const [data, setData] = useState<T>(initialData)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fetcherRef = useRef(fetcher)
  const onErrorRef = useRef(onError)
  const activeAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    fetcherRef.current = fetcher
    onErrorRef.current = onError
  })

  const refresh = useCallback(async () => {
    if (!enabled) {
      activeAbortRef.current?.abort()
      setLoading(false)
      return
    }
    activeAbortRef.current?.abort()
    const controller = new AbortController()
    activeAbortRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const result = await fetcherRef.current(controller.signal)
      if (!controller.signal.aborted) {
        setData(result)
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : String(err))
        onErrorRef.current?.(err)
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
      }
    }
  }, [enabled])

  useEffect(() => {
    void refresh()
    return () => {
      activeAbortRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, refresh, ...deps])

  return { data, setData, loading, error, setError, refresh }
}
