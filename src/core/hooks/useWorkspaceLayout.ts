import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { ToolId, ToolMetadata } from '@/core/types/tools'
import type { HttpRequest } from '@/core/types/http'
import { recordRecentTool } from './useToolHistory'

const MOBILE_MEDIA_QUERY = '(max-width: 767px)'

const getInitialIsMobile = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(MOBILE_MEDIA_QUERY).matches
    : false

export function useWorkspaceLayout(tools: ToolMetadata[]) {
  const location = useLocation()
  const navigate = useNavigate()
  const [isMobile, setIsMobile] = useState<boolean>(getInitialIsMobile)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY)
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const [searchQuery, setSearchQuery] = useState<string>('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false)
  const [corsModalOpen, setCorsModalOpen] = useState<boolean>(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState<boolean>(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState<boolean>(false)
  const [pendingApiRequest, setPendingApiRequest] = useState<HttpRequest | undefined>(undefined)

  const activeTool =
    location.pathname === '/'
      ? undefined
      : tools.find(
          (tool) =>
            tool.path === location.pathname ||
            tool.children?.some((sub) => sub.path === location.pathname),
        )
  const selectedToolId: ToolId | undefined = activeTool?.id

  useEffect(() => {
    if (activeTool?.id) {
      recordRecentTool(activeTool.id)
    }
  }, [activeTool?.id])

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

  return {
    pathname: location.pathname,
    navigate,
    isMobile,
    searchQuery,
    setSearchQuery,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    corsModalOpen,
    setCorsModalOpen,
    twoFactorOpen,
    setTwoFactorOpen,
    changePasswordOpen,
    setChangePasswordOpen,
    pendingApiRequest,
    selectedToolId,
    handleSelectTool,
    handleLoadIntoClient,
  }
}
