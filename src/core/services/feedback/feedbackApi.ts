import { authHttp } from '@/core/services/auth/authApi'
import { apiClient, type ApiEnvelope } from '@/core/services/http/apiClient'
import type { FeedbackTicket, SubmitFeedbackPayload } from '@/core/types/feedback'

export const feedbackApi = {
  async submit(payload: SubmitFeedbackPayload, authenticated: boolean): Promise<FeedbackTicket> {
    const client = authenticated ? authHttp : apiClient
    const res = await client.post<ApiEnvelope<FeedbackTicket>>('/core/feedback/submit', payload)
    return res.data.data
  },

  async myTickets(): Promise<FeedbackTicket[]> {
    const res = await authHttp.get<ApiEnvelope<FeedbackTicket[]>>('/core/feedback/my-tickets')
    return res.data.data
  },
}
