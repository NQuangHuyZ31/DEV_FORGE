export type UrlEncodeMode = 'component' | 'full'

export interface UrlResult {
  success: boolean
  result: string
  error?: string
}

export interface UrlEncodeOptions {
  mode?: UrlEncodeMode
  spaceAsPlus?: boolean
}

export interface UrlQueryParam {
  id: string
  key: string
  value: string
}

export interface ParsedUrlDetails {
  valid: boolean
  href?: string
  protocol?: string
  host?: string
  hostname?: string
  port?: string
  pathname?: string
  search?: string
  hash?: string
  origin?: string
  params: UrlQueryParam[]
  error?: string
}

export interface UtmParamsInput {
  baseUrl: string
  source?: string
  medium?: string
  campaign?: string
  term?: string
  content?: string
}
