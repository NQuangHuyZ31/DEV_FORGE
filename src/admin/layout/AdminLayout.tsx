import React, { useState } from 'react'
import { Grid, Layout, Typography } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChangePasswordModal } from '@/core/components/auth/ChangePasswordModal'
import { TwoFactorModal } from '@/core/components/auth/TwoFactorModal'
import { LanguageSwitcher } from '@/core/components/common/LanguageSwitcher'
import { NotFoundPage } from '@/core/components/common/NotFoundPage'
import { ToolPageSkeleton } from '@/core/components/common/ToolPageSkeleton'
import { useAuth } from '@/core/hooks/useAuth'
import { useMaintenanceMode } from '@/core/hooks/useMaintenanceMode'
import { useTheme } from '@/core/hooks/useTheme'
import { useThemeEffects } from '@/core/hooks/useThemeEffects'
import { AdminAuditTab } from '../components/AdminAuditTab'
import { AdminOverviewTab } from '../components/AdminOverviewTab'
import { AdminSettingsTab } from '../components/AdminSettingsTab'
import { AdminTicketsTab } from '../components/AdminTicketsTab'
import { AdminUsersTab } from '../components/AdminUsersTab'
import { useAdminConsole } from '../hooks/useAdminConsole'
import { AdminHeader } from './AdminHeader'
import { AdminSidebar } from './AdminSidebar'

const { Content, Footer } = Layout
const { Text } = Typography

export const AdminLayout: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth()
  const { isDarkMode, toggleTheme } = useTheme()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const screens = Grid.useBreakpoint()
  const isMobile = !screens.md

  const isAdmin = user?.role === 'admin'
  const consoleData = useAdminConsole(isAdmin)
  const maintenance = useMaintenanceMode()
  const themeFx = useThemeEffects()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  if (authLoading) {
    return <div className="p-6 min-h-screen"><ToolPageSkeleton /></div>
  }
  if (!isAdmin || !user) {
    return <NotFoundPage />
  }

  const renderSection = () => {
    if (location.pathname.startsWith('/admin/tickets')) {
      return (
        <AdminTicketsTab
          tickets={consoleData.tickets}
          loading={consoleData.loading}
          statusFilter={consoleData.statusFilter}
          onStatusFilterChange={consoleData.setStatusFilter}
          onRefresh={() => void consoleData.refresh()}
        />
      )
    }
    if (location.pathname.startsWith('/admin/audit')) {
      return <AdminAuditTab logs={consoleData.logs} loading={consoleData.loading} />
    }
    if (location.pathname.startsWith('/admin/users')) {
      return (
        <AdminUsersTab
          users={consoleData.users}
          loading={consoleData.loading}
          userSearch={consoleData.userSearch}
          onUserSearchChange={consoleData.setUserSearch}
        />
      )
    }
    if (location.pathname.startsWith('/admin/settings')) {
      return (
        <AdminSettingsTab
          maintenanceSettings={maintenance.settings}
          savingMaintenance={maintenance.saving}
          onSaveMaintenance={maintenance.updateSettings}
          globalTheme={themeFx.globalTheme}
          savingTheme={themeFx.savingGlobal}
          onSaveGlobalTheme={themeFx.updateGlobalTheme}
        />
      )
    }
    return <AdminOverviewTab overview={consoleData.overview} loading={consoleData.loading} />
  }

  return (
    <Layout className="min-h-screen" style={{ minHeight: '100dvh' }}>
      <AdminHeader
        user={user}
        isDarkMode={isDarkMode}
        isMobile={isMobile}
        loading={consoleData.loading}
        onToggleTheme={toggleTheme}
        onOpenMobileMenu={() => setMobileOpen(true)}
        onRefresh={() => void consoleData.refresh()}
        onBackToApp={() => void navigate('/')}
        onOpenTwoFactor={() => setTwoFactorOpen(true)}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
        onLogout={() => void logout()}
      />
      <Layout className="flex-1">
        <AdminSidebar
          activePath={location.pathname}
          openTicketsCount={consoleData.overview?.open_tickets ?? 0}
          collapsed={collapsed}
          isMobile={isMobile}
          mobileOpen={mobileOpen}
          onCollapse={setCollapsed}
          onCloseMobile={() => setMobileOpen(false)}
          onNavigate={(path) => void navigate(path)}
          mobileControls={<LanguageSwitcher />}
        />
        <Layout className="px-3 pb-4 md:px-6 md:pb-6 flex-1 flex flex-col">
          <Content className="py-4 md:py-6 flex-1">{renderSection()}</Content>
          <Footer className="text-center !py-3 !px-0 text-[13px]">
            <Text type="secondary">{t('layout.footer', { version: __APP_VERSION__ })}</Text>
          </Footer>
        </Layout>
      </Layout>
      <TwoFactorModal open={twoFactorOpen} onClose={() => setTwoFactorOpen(false)} />
      <ChangePasswordModal open={changePasswordOpen} onClose={() => setChangePasswordOpen(false)} />
    </Layout>
  )
}
