import { apiClient, type ApiEnvelope } from '@/core/services/http/apiClient'
import type { MaintenanceSettings } from '@/core/types/maintenance'

export const maintenanceApi = {
  async getCurrent(): Promise<MaintenanceSettings> {
    const res = await apiClient.get<ApiEnvelope<MaintenanceSettings>>('/core/maintenance/current')
    return res.data.data
  },

  async update(payload: MaintenanceSettings): Promise<MaintenanceSettings> {
    const res = await apiClient.post<ApiEnvelope<MaintenanceSettings>>('/core/maintenance/update', payload)
    return res.data.data
  },
}
