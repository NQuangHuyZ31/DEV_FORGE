import { defaultHttpClient } from '@/core/services/http/http-client'
import type { ApiAssertionRule, ApiEnvVar, FolderRunItemResult, SavedApiRequest } from '../types/apiClient'
import { evaluateAssertions } from './assertionEvaluator'
import { resolveRequestWithEnv } from './envResolver'

export async function runSavedRequestsFolder(
  requests: SavedApiRequest[],
  envVars: ApiEnvVar[],
  assertions: ApiAssertionRule[],
  onProgress?: (item: FolderRunItemResult) => void,
): Promise<FolderRunItemResult[]> {
  const results: FolderRunItemResult[] = []

  for (const saved of requests) {
    const startedAt = Date.now()
    const resolvedReq = resolveRequestWithEnv(saved.request, envVars)
    const execRes = await defaultHttpClient.execute(resolvedReq)
    const durationMs = execRes.response?.durationMs ?? Date.now() - startedAt
    const assertionResults = execRes.response ? evaluateAssertions(assertions, execRes.response) : []
    const assertionsOk = assertionResults.every((a) => a.passed)

    const item: FolderRunItemResult = {
      requestId: saved.id,
      name: saved.name,
      method: saved.request.method,
      url: resolvedReq.url,
      status: execRes.response?.status ?? execRes.error?.status,
      durationMs,
      passed: execRes.success && assertionsOk,
      error: execRes.error?.message,
    }
    results.push(item)
    onProgress?.(item)
  }

  return results
}
