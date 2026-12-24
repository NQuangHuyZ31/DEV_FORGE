import axios from 'axios'
import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type { MockResponsePayload, ReplayResult, WebhookEndpointItem, WebhookRequestItem } from '../types/webhook'

export const webhookApi = {
  async listEndpoints(): Promise<WebhookEndpointItem[]> {
    const r = await authHttp.get<ApiEnvelope<WebhookEndpointItem[]>>('/webhook/endpoint/list')
    return r.data.data
  },
  async createEndpoint(name: string): Promise<WebhookEndpointItem> {
    const r = await authHttp.post<ApiEnvelope<WebhookEndpointItem>>('/webhook/endpoint/create', { name })
    return r.data.data
  },
  async updateMock(payload: MockResponsePayload): Promise<WebhookEndpointItem> {
    const r = await authHttp.post<ApiEnvelope<WebhookEndpointItem>>('/webhook/endpoint/update-mock', payload)
    return r.data.data
  },
  async rotateToken(endpointId: number): Promise<WebhookEndpointItem> {
    const r = await authHttp.post<ApiEnvelope<WebhookEndpointItem>>('/webhook/endpoint/rotate', { endpoint_id: endpointId })
    return r.data.data
  },
  async deleteEndpoint(endpointId: number): Promise<void> {
    await authHttp.post('/webhook/endpoint/delete', { endpoint_id: endpointId })
  },
  async listRequests(endpointId: number, limit = 50): Promise<WebhookRequestItem[]> {
    const r = await authHttp.get<ApiEnvelope<WebhookRequestItem[]>>('/webhook/endpoint/requests', {
      params: { endpoint_id: endpointId, limit },
    })
    return r.data.data
  },
  async clearRequests(endpointId: number): Promise<void> {
    await authHttp.post('/webhook/endpoint/clear', { endpoint_id: endpointId })
  },
  async deleteRequest(endpointId: number, requestId: number): Promise<void> {
    await authHttp.post('/webhook/endpoint/delete-request', { endpoint_id: endpointId, request_id: requestId })
  },
  async replayRequest(endpointId: number, requestId: number, targetUrl: string): Promise<ReplayResult> {
    const r = await authHttp.post<ApiEnvelope<ReplayResult>>('/webhook/endpoint/replay', {
      endpoint_id: endpointId,
      request_id: requestId,
      target_url: targetUrl,
    })
    return r.data.data
  },
  async sendOutboundViaBackend(url: string, method: string, headers: Record<string, string>, body: string): Promise<ReplayResult> {
    const r = await authHttp.post<ApiEnvelope<ReplayResult>>('/webhook/endpoint/send-outbound', {
      url,
      method,
      headers,
      body,
    })
    return r.data.data
  },
  async sendOutboundWebhook(url: string, method: string, headers: Record<string, string>, data: string): Promise<{ status: number; body: string }> {
    const resp = await axios.request({
      url,
      method,
      headers,
      data: method.toUpperCase() === 'GET' ? undefined : data,
      timeout: 10000,
      validateStatus: () => true,
    })
    const body = typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data, null, 2)
    return { status: resp.status, body }
  },
}
