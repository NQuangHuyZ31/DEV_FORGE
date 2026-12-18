import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Grid } from 'antd'
import type { ToolId, ToolMetadata } from '@/core/types/tools'
import type { HttpRequest } from '@/core/types/http'

export function useWorkspaceLayout(tools: ToolMetadata[]) {
  const location = useLocation()
  const navigate = useNavigate()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false

  const [searchQuery, setSearchQuery] = useState<string>('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false)
  const [corsModalOpen, setCorsModalOpen] = useState<boolean>(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState<boolean>(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState<boolean>(false)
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
