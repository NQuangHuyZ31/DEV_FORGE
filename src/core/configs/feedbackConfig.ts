import type { FeedbackStatus } from '@/core/types/feedback'

export const FEEDBACK_STATUS_COLOR: Record<FeedbackStatus, string> = {
  open: 'blue',
  in_progress: 'gold',
  resolved: 'green',
  closed: 'default',
}
