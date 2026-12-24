export interface MaintenanceSettings {
  enabled: boolean
  title: string | null
  message: string | null
  estimated_end_at: string | null
  allow_admin_bypass: boolean
}

export const DEFAULT_MAINTENANCE_SETTINGS: MaintenanceSettings = {
  enabled: false,
  title: null,
  message: null,
  estimated_end_at: null,
  allow_admin_bypass: true,
}
