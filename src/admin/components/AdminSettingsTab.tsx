import React from 'react'
import { Col, Row } from 'antd'
import type { MaintenanceSettings } from '@/core/types/maintenance'
import type { GlobalThemeSettings } from '@/core/types/theme'
import { AdminMaintenanceCard } from './AdminMaintenanceCard'
import { AdminThemeCard } from './AdminThemeCard'

interface Props {
  maintenanceSettings: MaintenanceSettings
  savingMaintenance: boolean
  onSaveMaintenance: (next: MaintenanceSettings) => Promise<MaintenanceSettings>
  globalTheme: GlobalThemeSettings
  savingTheme: boolean
  onSaveGlobalTheme: (next: GlobalThemeSettings) => Promise<GlobalThemeSettings>
}

export const AdminSettingsTab: React.FC<Props> = ({
  maintenanceSettings,
  savingMaintenance,
  onSaveMaintenance,
  globalTheme,
  savingTheme,
  onSaveGlobalTheme,
}) => (
  <Row gutter={[16, 16]}>
    <Col xs={24} lg={12}>
      <AdminMaintenanceCard
        settings={maintenanceSettings}
        saving={savingMaintenance}
        onSave={onSaveMaintenance}
      />
    </Col>
    <Col xs={24} lg={12}>
      <AdminThemeCard
        globalTheme={globalTheme}
        saving={savingTheme}
        onSaveGlobal={onSaveGlobalTheme}
      />
    </Col>
  </Row>
)
