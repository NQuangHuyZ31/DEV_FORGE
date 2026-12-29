import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type { AdminAuditLog, AdminOverview, AdminUserItem } from '@/core/types/admin'
import type { FeedbackStatus, FeedbackTicket } from '@/core/types/feedback'

export const adminApi = {
  async getOverview(): Promise<AdminOverview> {
    const res = await authHttp.get<ApiEnvelope<AdminOverview>>('/core/admin/overview')
    return res.data.data
  },

  async listTickets(params?: { status?: string; type?: string }): Promise<FeedbackTicket[]> {
    const res = await authHttp.get<ApiEnvelope<FeedbackTicket[]>>('/core/admin/tickets', { params })
    return res.data.data
  },

  async replyTicket(payload: { id: number; status: FeedbackStatus; admin_reply?: string }): Promise<FeedbackTicket> {
    const res = await authHttp.post<ApiEnvelope<FeedbackTicket>>('/core/admin/reply-ticket', payload)
    return res.data.data
  },

  async listAuditLogs(action?: string): Promise<AdminAuditLog[]> {
    const res = await authHttp.get<ApiEnvelope<AdminAuditLog[]>>('/core/admin/audit-logs', {
      params: action ? { action } : undefined,
    })
    return res.data.data
  },

  async listUsers(q?: string): Promise<AdminUserItem[]> {
    const res = await authHttp.get<ApiEnvelope<AdminUserItem[]>>('/core/admin/users', {
      params: q ? { q } : undefined,
    })
    return res.data.data
  },
}
