import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuth } from '@/core/hooks/useAuth'

interface LocationState {
  from?: {
    pathname?: string
    search?: string
  }
}

interface GuestOnlyProps {
  children?: React.ReactNode
}

export const GuestOnly: React.FC<GuestOnlyProps> = ({ children }) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-[320px] flex items-center justify-center">
        <Spin size="large" />
      </div>
    )
  }

  if (user) {
    const from = (location.state as LocationState | null)?.from
    const target = from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/json-formatter'
    return <Navigate to={target} replace />
  }

  return children ? <>{children}</> : <Outlet />
}
