import type { HttpMethod, HttpRequest, KeyValuePair } from '@/core/types/http'

export type RequestCodeLang = 'curl' | 'fetch' | 'axios' | 'php'

export interface SavedApiRequest {
  id: string
  name: string
  folderId: string
  request: HttpRequest
  updatedAt: string
}

export interface ApiFolder {
  id: string
  name: string
  createdAt: string
}

export interface ApiCollectionStore {
  folders: ApiFolder[]
  requests: SavedApiRequest[]
}

export interface ApiHistoryItem {
  id: string
  method: HttpMethod
  url: string
  status?: number
  durationMs?: number
  timestamp: string
  request: HttpRequest
}

export interface ApiEnvVar {
  id: string
  key: string
  value: string
  enabled: boolean
}

export interface ParsedCurlRequest {
  method: HttpMethod
  url: string
  headers: KeyValuePair[]
  bodyType: HttpRequest['bodyType']
  bodyContent: string
}

export type ApiAssertionTarget = 'status' | 'durationMs' | 'bodyContains' | 'jsonPathExists'

export interface ApiAssertionRule {
  id: string
  enabled: boolean
  target: ApiAssertionTarget
  expected: string
}

export interface ApiAssertionResult {
  id: string
  label: string
  passed: boolean
  actual: string
}
