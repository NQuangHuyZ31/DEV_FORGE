import { authHttp } from '@/core/services/auth/authApi'
import type { GlobalThemeSettings } from '@/core/types/theme'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const themeApi = {
  async getCurrent(): Promise<GlobalThemeSettings> {
    const res = await authHttp.get<ApiEnvelope<GlobalThemeSettings>>('/theme/theme/current')
    return res.data.data
  },

  async updateGlobal(payload: GlobalThemeSettings): Promise<GlobalThemeSettings> {
    const res = await authHttp.post<ApiEnvelope<GlobalThemeSettings>>('/theme/theme/update', payload)
    return res.data.data
  },
}
