import React, { useState } from 'react'
import { useLocation, useNavigate, useRoutes } from 'react-router-dom'
import { Layout, ConfigProvider, theme as antdTheme, Typography, Grid } from 'antd'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import type { ToolId, ToolMetadata, ToolRoutesBuilder } from '@/core/types/tools'
import type { HttpRequest } from '@/core/types/http'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'
import { CorsInfoModal } from '@/core/components/common/CorsInfoModal'
import { TwoFactorModal } from '@/core/components/auth/TwoFactorModal'
import { useAuth } from '@/core/hooks/useAuth'

const { Content, Footer } = Layout
const { Text } = Typography

interface AppLayoutProps {
  tools: ToolMetadata[]
  buildRoutes: ToolRoutesBuilder
}

export const AppLayout: React.FC<AppLayoutProps> = ({ tools, buildRoutes }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = getStorageItem('devforge_theme')
    return saved !== null ? saved === 'dark' : true
  })
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false)
  const { user, logout } = useAuth()
  const [corsModalOpen, setCorsModalOpen] = useState<boolean>(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState<boolean>(false)
  const [pendingApiRequest, setPendingApiRequest] = useState<HttpRequest | undefined>(undefined)

  const handleToggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev
      setStorageItem('devforge_theme', next ? 'dark' : 'light')
      return next
    })
  }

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
    })
  )

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 8,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontFamilyCode: "'JetBrains Mono', Consolas, Monaco, monospace",
          colorBgLayout: isDarkMode ? '#0b0f19' : '#f8fafc',
          colorBgContainer: isDarkMode ? '#111827' : '#ffffff',
          colorBgElevated: isDarkMode ? '#1e293b' : '#ffffff',
          colorBorderSecondary: isDarkMode ? '#1f2937' : '#e2e8f0',
        },
      }}
    >
      <div className={`app-root ${isDarkMode ? 'dark-theme' : 'light-theme'}`}>
        <Layout className="min-h-screen">
          <AppHeader
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isDarkMode={isDarkMode}
            onToggleTheme={handleToggleTheme}
            onOpenCorsGuide={() => setCorsModalOpen(true)}
            isMobile={isMobile}
            onOpenMobileMenu={() => setMobileDrawerOpen(true)}
            user={user}
            onOpenLogin={() => void navigate('/login')}
            onOpenTwoFactor={() => setTwoFactorOpen(true)}
            onLogout={() => void logout()}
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
                {routeElement}
              </Content>

              <Footer className="text-center !py-4 !px-0 text-[13px]">
                <Text type="secondary">
                  DevForge v1.3 • Privacy First (In-Browser Execution Only) • Built with React, TypeScript & Ant Design
                </Text>
              </Footer>
            </Layout>
          </Layout>
        </Layout>

        <CorsInfoModal open={corsModalOpen} onClose={() => setCorsModalOpen(false)} />
        <TwoFactorModal open={twoFactorOpen} onClose={() => setTwoFactorOpen(false)} />
      </div>
    </ConfigProvider>
  )
}
