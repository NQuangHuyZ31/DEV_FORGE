import type { AiTaskRole } from '../types/ai'

export const AI_TASK_ROLE_OPTIONS: Array<{ value: AiTaskRole; labelKey: string }> = [
  { value: 'general', labelKey: 'aiHub.roleGeneral' },
  { value: 'fast', labelKey: 'aiHub.roleFast' },
  { value: 'coding', labelKey: 'aiHub.roleCoding' },
]
