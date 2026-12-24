import React, { Suspense, lazy, useEffect, useState } from 'react'
import { useRoutes } from 'react-router-dom'
import { Alert, Button, Layout, Typography, Spin } from 'antd'
import { useTranslation } from 'react-i18next'
import type { ToolMetadata, ToolRoutesBuilder } from '@/core/types/tools'
import { useTheme } from '@/core/hooks/useTheme'
import { useAuth } from '@/core/hooks/useAuth'
import { useThemeEffects } from '@/core/hooks/useThemeEffects'
import { useWorkspaceLayout } from '@/core/hooks/useWorkspaceLayout'
import { useMaintenanceMode } from '@/core/hooks/useMaintenanceMode'
import { useRouteSeo } from '@/core/hooks/useRouteSeo'
import { ToolSeoSummary } from '@/core/components/common/ToolSeoSummary'
import { TwoFactorModal } from '@/core/components/auth/TwoFactorModal'
import { ChangePasswordModal } from '@/core/components/auth/ChangePasswordModal'
import { ThemeControl } from '@/core/components/theme/ThemeControl'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'

const { Content, Footer } = Layout
const { Text } = Typography
const LazyThemeOverlay = lazy(() =>
  import('@/core/components/theme/ThemeOverlay').then((m) => ({ default: m.ThemeOverlay })),
)
const LazyFloatingAiChat = lazy(() =>
  import('@/core/components/ai/FloatingAiChat').then((m) => ({ default: m.FloatingAiChat })),
)
const LazyMaintenanceScreen = lazy(() =>
  import('@/core/components/maintenance/MaintenanceScreen').then((m) => ({ default: m.MaintenanceScreen })),
)
const LazyMaintenanceControlModal = lazy(() =>
  import('@/core/components/maintenance/MaintenanceControlModal').then((m) => ({ default: m.MaintenanceControlModal })),
)

interface WorkspaceLayoutProps {
  tools: ToolMetadata[]
  buildRoutes: ToolRoutesBuilder
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({ tools, buildRoutes }) => {
  const { isDarkMode, toggleTheme } = useTheme()
  const { t } = useTranslation()
  const { user, loading: authLoading, logout } = useAuth()
  const themeFx = useThemeEffects()
  const ws = useWorkspaceLayout(tools)
  const maintenance = useMaintenanceMode()
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false)
  const activeTool = tools.find((item) => item.id === ws.selectedToolId)
  const [overlayReady, setOverlayReady] = useState(false)

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setOverlayReady(true), { timeout: 1200 })
      return () => win.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(() => setOverlayReady(true), 600)
    return () => window.clearTimeout(timer)
  }, [])

  useRouteSeo({ pathname: ws.pathname, tool: activeTool })

  const routeElement = useRoutes(
    buildRoutes({
      pendingApiRequest: ws.pendingApiRequest,
      onSelectTool: ws.handleSelectTool,
      onLoadIntoClient: ws.handleLoadIntoClient,
    }),
  )

  const isAdmin = user?.role === 'admin'
  if (maintenance.settings.enabled && !(isAdmin && maintenance.settings.allow_admin_bypass)) {
    return (
      <Suspense fallback={null}>
        <LazyMaintenanceScreen settings={maintenance.settings} onReload={() => void maintenance.refresh()} />
      </Suspense>
    )
  }

  return (
    <Layout className="min-h-screen" style={{ minHeight: '100dvh' }}>
      {maintenance.settings.enabled && isAdmin && (
        <Alert
          banner
          type="warning"
          message={t('maintenance.adminBanner')}
          action={
            <Button size="small" type="primary" onClick={() => setMaintenanceModalOpen(true)}>
              {t('maintenance.manageBtn')}
            </Button>
          }
        />
      )}
      <AppHeader
        searchQuery={ws.searchQuery}
        onSearchChange={ws.setSearchQuery}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        isMobile={ws.isMobile}
        onOpenMobileMenu={() => ws.setMobileDrawerOpen(true)}
        user={user}
        authLoading={authLoading}
        onOpenLogin={() => void ws.navigate('/login')}
        onOpenTwoFactor={() => ws.setTwoFactorOpen(true)}
        onOpenChangePassword={() => ws.setChangePasswordOpen(true)}
        onOpenMaintenance={isAdmin ? () => setMaintenanceModalOpen(true) : undefined}
        onLogout={() => void logout()}
        effectsControl={
          <ThemeControl
            globalTheme={themeFx.globalTheme}
            activeTheme={themeFx.effective.activeTheme}
            enabled={themeFx.effective.enabled}
            clickBurst={themeFx.effective.clickBurst}
            clickRipple={themeFx.effective.clickRipple}
            cursorTrail={themeFx.effective.cursorTrail}
            cardSpotlight={themeFx.effective.cardSpotlight}
            ambientParticles={themeFx.effective.ambientParticles}
            intensity={themeFx.effective.intensity}
            customConfig={themeFx.effective.customConfig}
            isPreviewing={themeFx.effective.isPreviewing}
            hasLocalOverride={themeFx.hasLocalOverride}
            isAdmin={user?.role === 'admin'}
            savingGlobal={themeFx.savingGlobal}
            compact={ws.isMobile}
            onSetEnabled={themeFx.setEnabled}
            onToggleEffect={themeFx.toggleEffect}
            onSetIntensity={themeFx.setIntensity}
            onSetPreviewTheme={themeFx.setPreviewTheme}
            onSetCustomConfig={themeFx.setCustomConfig}
            onResetLocal={themeFx.resetLocalPrefs}
            onSaveGlobalTheme={themeFx.updateGlobalTheme}
          />
        }
      />
      {overlayReady && (
        <Suspense fallback={null}>
          <LazyThemeOverlay
            activeTheme={themeFx.effective.activeTheme}
            enabled={themeFx.effective.enabled}
            clickBurst={themeFx.effective.clickBurst}
            clickRipple={themeFx.effective.clickRipple}
            cursorTrail={themeFx.effective.cursorTrail}
            cardSpotlight={themeFx.effective.cardSpotlight}
            ambientParticles={themeFx.effective.ambientParticles}
            intensity={themeFx.effective.intensity}
            customConfig={themeFx.effective.customConfig}
          />
        </Suspense>
      )}

      <Layout className="flex-1">
        <AppSidebar
          tools={tools}
          selectedToolId={ws.selectedToolId}
          activePath={ws.pathname}
          onSelectTool={ws.handleSelectTool}
          onSelectPath={(path) => void ws.navigate(path)}
          searchQuery={ws.searchQuery}
          onSearchChange={ws.setSearchQuery}
          collapsed={ws.sidebarCollapsed}
          onCollapse={ws.setSidebarCollapsed}
          isDarkMode={isDarkMode}
          isMobile={ws.isMobile}
          mobileOpen={ws.mobileDrawerOpen}
          onCloseMobile={() => ws.setMobileDrawerOpen(false)}
        />

        <Layout className="px-3 pb-4 md:px-6 md:pb-6 flex-1 flex flex-col">
          <Content className="py-4 md:py-6 flex-1 flex flex-col">
            <div className="flex-1">
              <Suspense
                fallback={
                  <div className="flex justify-center items-center py-16 min-h-[480px]">
                    <Spin size="large" />
                  </div>
                }
              >
                {routeElement}
              </Suspense>
            </div>
            <ToolSeoSummary tool={activeTool} />
          </Content>

          <Footer className="text-center !py-4 !px-0 text-[13px]">
            <Text type="secondary">{t('layout.footer', { version: __APP_VERSION__ })}</Text>
          </Footer>
        </Layout>
      </Layout>

      <TwoFactorModal open={ws.twoFactorOpen} onClose={() => ws.setTwoFactorOpen(false)} />
      <ChangePasswordModal open={ws.changePasswordOpen} onClose={() => ws.setChangePasswordOpen(false)} />
      {isAdmin && maintenanceModalOpen && (
        <Suspense fallback={null}>
          <LazyMaintenanceControlModal
            open={maintenanceModalOpen}
            settings={maintenance.settings}
            saving={maintenance.saving}
            onClose={() => setMaintenanceModalOpen(false)}
            onSave={maintenance.updateSettings}
          />
        </Suspense>
      )}
      {user && (
        <Suspense fallback={null}>
          <LazyFloatingAiChat
            key={user.id}
            userId={user.id}
            activeToolName={activeTool ? t(`tools.${activeTool.id}`, { defaultValue: activeTool.name }) : undefined}
          />
        </Suspense>
      )}
    </Layout>
  )
}
