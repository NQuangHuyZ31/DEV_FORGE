import type { UrlEncodeMode, UrlEncodeOptions, UrlResult } from '../types/url'

export type {
  UrlEncodeMode,
  UrlEncodeOptions,
  UrlResult,
  UrlQueryParam,
  ParsedUrlDetails,
  UtmParamsInput,
} from '../types/url'

export function encodeUrl(
  input: string,
  modeOrOptions: UrlEncodeMode | UrlEncodeOptions = 'component',
): UrlResult {
  if (input === '') {
    return { success: true, result: '' }
  }

  const opts: UrlEncodeOptions =
    typeof modeOrOptions === 'string' ? { mode: modeOrOptions } : modeOrOptions
  const mode = opts.mode ?? 'component'

  try {
    let encoded = mode === 'component' ? encodeURIComponent(input) : encodeURI(input)
    if (opts.spaceAsPlus && mode === 'component') {
      encoded = encoded.replace(/%20/g, '+')
    }
    return { success: true, result: encoded }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to encode URL',
    }
  }
}

export function decodeUrl(
  input: string,
  modeOrOptions: UrlEncodeMode | UrlEncodeOptions = 'component',
): UrlResult {
  if (input === '') {
    return { success: true, result: '' }
  }

  const opts: UrlEncodeOptions =
    typeof modeOrOptions === 'string' ? { mode: modeOrOptions } : modeOrOptions
  const mode = opts.mode ?? 'component'

  try {
    const normalized = opts.spaceAsPlus && mode === 'component' ? input.replace(/\+/g, '%20') : input
    const decoded = mode === 'component' ? decodeURIComponent(normalized) : decodeURI(normalized)
    return { success: true, result: decoded }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    return {
      success: false,
      result: '',
      error: errorMsg.includes('URI malformed')
        ? 'Invalid URL encoding: contains malformed percent-encoded sequences (e.g., incomplete % sequence)'
        : errorMsg,
    }
  }
}

export function processUrlBatch(
  input: string,
  action: 'encode' | 'decode',
  options: UrlEncodeOptions,
): UrlResult {
  if (input === '') return { success: true, result: '' }
  const lines = input.split(/\r?\n/)
  const out: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line === '') {
      out.push('')
      continue
    }
    const res = action === 'encode' ? encodeUrl(line, options) : decodeUrl(line, options)
    if (!res.success) {
      return { success: false, result: '', error: `Line ${i + 1}: ${res.error}` }
    }
    out.push(res.result)
  }

  return { success: true, result: out.join('\n') }
}
