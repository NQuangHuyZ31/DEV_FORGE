import type { BodyType, FormDataItem, HttpMethod } from '@/core/types/http'

export function prepareBody(
  bodyType: BodyType,
  bodyContent: string,
  method: HttpMethod,
  formDataItems?: FormDataItem[],
  binaryFile?: File | null,
): { body?: string | FormData | File; error?: string } {
  const hasFormEntries = (formDataItems ?? []).some((item) => item.enabled && item.key.trim() !== '')
  if (method === 'GET') {
    const hasGetPayload =
      (bodyType === 'form-data' && hasFormEntries) ||
      (bodyType === 'binary' && Boolean(binaryFile)) ||
      (bodyType !== 'none' && bodyType !== 'form-data' && bodyType !== 'binary' && bodyContent.trim() !== '')
    if (hasGetPayload) {
      return { error: 'HTTP GET requests should not include a body payload.' }
    }
    return { body: undefined }
  }

  if (bodyType === 'form-data') {
    if (!hasFormEntries) return { body: undefined }
    const form = new FormData()
    for (const item of formDataItems ?? []) {
      const key = item.key.trim()
      if (!item.enabled || !key) continue
      if (item.type === 'file') {
        if (item.file) form.append(key, item.file)
      } else {
        form.append(key, item.value)
      }
    }
    return { body: form }
  }

  if (bodyType === 'binary') return { body: binaryFile ?? undefined }
  if (bodyType === 'none' || !bodyContent || bodyContent.trim() === '') return { body: undefined }

  if (bodyType === 'json') {
    try {
      JSON.parse(bodyContent)
      return { body: bodyContent }
    } catch (err: unknown) {
      return {
        error: `JSON body syntax error: ${err instanceof Error ? err.message : String(err)}`,
      }
    }
  }

  return { body: bodyContent }
}
