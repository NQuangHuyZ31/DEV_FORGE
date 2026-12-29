export type FeedbackType = 'bug' | 'feature' | 'support' | 'other'
export type FeedbackStatus = 'open' | 'in_progress' | 'resolved' | 'closed'

export interface FeedbackActor {
  id: number
  name: string
  email: string
}

export interface FeedbackTicket {
  id: number
  type: FeedbackType
  subject: string
  message: string
  contact_email: string | null
  page_path: string | null
  status: FeedbackStatus
  admin_reply: string | null
  handled_by?: FeedbackActor | null
  submitted_by?: FeedbackActor | null
  replied_at: string | null
  created_at: string | null
  updated_at?: string | null
}

export interface SubmitFeedbackPayload {
  type: FeedbackType
  subject: string
  message: string
  contact_email?: string
  page_path?: string
}
