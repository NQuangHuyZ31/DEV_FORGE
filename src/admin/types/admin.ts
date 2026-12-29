export interface AdminTopTool {
  tool_id: string
  hits: number
}

export interface AdminEventBreakdown {
  event_name: string
  category: string
  hits: number
}

export interface AdminOverview {
  total_users: number
  new_users_7d: number
  tool_events_7d: number
  open_tickets: number
  top_tools: AdminTopTool[]
  events_by_type?: AdminEventBreakdown[]
}

export interface AdminAuditLog {
  id: number
  user_id: number | null
  actor_email: string | null
  action: string
  target: string | null
  ip_address: string | null
  metadata: Record<string, unknown> | null
  created_at: string | null
}

export interface AdminUserItem {
  id: number
  name: string
  email: string
  role: string
  two_factor_enabled: boolean
  created_at: string | null
}
