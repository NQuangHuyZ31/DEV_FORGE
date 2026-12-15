import { authHttp } from '@/core/services/auth/authApi'
import type { RegexPreset } from '../configs/regexPresets'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const regexPresetApi = {
  async list(): Promise<RegexPreset[]> {
    const res = await authHttp.get<ApiEnvelope<RegexPreset[]>>('/regex/preset/index')
    return res.data.data
  },

  async save(payload: Omit<RegexPreset, 'id' | 'isCustom'> & { id?: number }): Promise<RegexPreset> {
    const res = await authHttp.post<ApiEnvelope<RegexPreset>>('/regex/preset/save', {
      id: payload.id,
      name: payload.name,
      category: payload.category,
      pattern: payload.pattern,
      flags: payload.flags,
      description: payload.description,
      sample_text: payload.sampleText,
    })
    return res.data.data
  },

  async remove(id: number): Promise<void> {
    await authHttp.post('/regex/preset/delete', { id })
  },
}
