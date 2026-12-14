import React, { Suspense, useState } from 'react'
import { useLocation, useNavigate, useRoutes } from 'react-router-dom'
import { Layout, Typography, Grid, Spin } from 'antd'
import type { ToolId, ToolMetadata, ToolRoutesBuilder } from '@/core/types/tools'
import type { HttpRequest } from '@/core/types/http'
import { useTheme } from '@/core/hooks/useTheme'
import { useAuth } from '@/core/hooks/useAuth'
import { useThemeEffects } from '@/core/hooks/useThemeEffects'
import { CorsInfoModal } from '@/core/components/common/CorsInfoModal'
import { TwoFactorModal } from '@/core/components/auth/TwoFactorModal'
import { ThemeControl } from '@/core/components/theme/ThemeControl'
import { ThemeOverlay } from '@/core/components/theme/ThemeOverlay'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'

const { Content, Footer } = Layout
const { Text } = Typography

interface WorkspaceLayoutProps {
  tools: ToolMetadata[]
  buildRoutes: ToolRoutesBuilder
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({ tools, buildRoutes }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const { isDarkMode, toggleTheme } = useTheme()
  const { user, loading: authLoading, logout } = useAuth()
  const themeFx = useThemeEffects()

  const [searchQuery, setSearchQuery] = useState<string>('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false)
  const [corsModalOpen, setCorsModalOpen] = useState<boolean>(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState<boolean>(false)
  const [pendingApiRequest, setPendingApiRequest] = useState<HttpRequest | undefined>(undefined)

  const activeTool =
    tools.find(
      (tool) =>
        tool.path === location.pathname ||
        tool.children?.some((sub) => sub.path === location.pathname),
    ) ?? tools[0]
  const selectedToolId: ToolId = activeTool?.id ?? 'json-formatter'

  const handleSelectTool = (id: ToolId) => {
    const target = tools.find((tool) => tool.id === id)
    if (target) {
      void navigate(target.path)
    }
  }

  const handleLoadIntoClient = (req: HttpRequest) => {
    setPendingApiRequest(req)
    handleSelectTool('api-client')
  }

  const routeElement = useRoutes(
    buildRoutes({
      pendingApiRequest,
      onSelectTool: handleSelectTool,
      onLoadIntoClient: handleLoadIntoClient,
    }),
  )

  return (
    <Layout className="min-h-screen">
      <AppHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        onOpenCorsGuide={() => setCorsModalOpen(true)}
        isMobile={isMobile}
        onOpenMobileMenu={() => setMobileDrawerOpen(true)}
        user={user}
        authLoading={authLoading}
        onOpenLogin={() => void navigate('/login')}
        onOpenTwoFactor={() => setTwoFactorOpen(true)}
        onLogout={() => void logout()}
        effectsControl={
          <ThemeControl
            globalTheme={themeFx.globalTheme}
            activeTheme={themeFx.effective.activeTheme}
            enabled={themeFx.effective.enabled}
            clickBurst={themeFx.effective.clickBurst}
            cursorTrail={themeFx.effective.cursorTrail}
            cardSpotlight={themeFx.effective.cardSpotlight}
            ambientParticles={themeFx.effective.ambientParticles}
            intensity={themeFx.effective.intensity}
            isPreviewing={themeFx.effective.isPreviewing}
            hasLocalOverride={themeFx.hasLocalOverride}
            isAdmin={user?.role === 'admin'}
            savingGlobal={themeFx.savingGlobal}
            compact={isMobile}
            onSetEnabled={themeFx.setEnabled}
            onToggleEffect={themeFx.toggleEffect}
            onSetIntensity={themeFx.setIntensity}
            onSetPreviewTheme={themeFx.setPreviewTheme}
            onResetLocal={themeFx.resetLocalPrefs}
            onSaveGlobalTheme={themeFx.updateGlobalTheme}
          />
        }
      />
      <ThemeOverlay
        activeTheme={themeFx.effective.activeTheme}
        enabled={themeFx.effective.enabled}
        clickBurst={themeFx.effective.clickBurst}
        cursorTrail={themeFx.effective.cursorTrail}
        cardSpotlight={themeFx.effective.cardSpotlight}
        ambientParticles={themeFx.effective.ambientParticles}
        intensity={themeFx.effective.intensity}
      />

      <Layout>
        <AppSidebar
          tools={tools}
          selectedToolId={selectedToolId}
          activePath={location.pathname}
          onSelectTool={handleSelectTool}
          onSelectPath={(path) => void navigate(path)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          collapsed={sidebarCollapsed}
          onCollapse={setSidebarCollapsed}
          isDarkMode={isDarkMode}
          isMobile={isMobile}
          mobileOpen={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
        />

        <Layout className="px-3 pb-4 md:px-6 md:pb-6">
          <Content className="py-4 md:py-6 min-h-[480px]">
            <Suspense
              fallback={
                <div className="flex justify-center items-center py-16">
                  <Spin size="large" />
                </div>
              }
            >
              {routeElement}
            </Suspense>
          </Content>

          <Footer className="text-center !py-4 !px-0 text-[13px]">
            <Text type="secondary">
              DevForge v1.3 • Privacy First (In-Browser Execution Only) • Built with React, TypeScript & Ant Design
            </Text>
          </Footer>
        </Layout>
      </Layout>

      <CorsInfoModal open={corsModalOpen} onClose={() => setCorsModalOpen(false)} />
      <TwoFactorModal open={twoFactorOpen} onClose={() => setTwoFactorOpen(false)} />
    </Layout>
  )
}
