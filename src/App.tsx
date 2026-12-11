import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Spin } from 'antd'
import { AuthProvider } from '@/core/context/AuthContext'
import { ThemeProvider } from '@/core/context/ThemeContext'
import { PublicLayout } from '@/core/components/layout/PublicLayout'
import { toolsRegistry } from '@/tools/registry'
import { buildToolRoutes } from '@/tools/routes'

const AuthPage = lazy(() =>
  import('@/core/components/auth/AuthPage').then((m) => ({ default: m.AuthPage })),
)
const AuthCallbackPage = lazy(() =>
  import('@/core/components/auth/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
)
const WorkspaceLayout = lazy(() =>
  import('@/core/components/layout/WorkspaceLayout').then((m) => ({ default: m.WorkspaceLayout })),
)

const PageFallback = (
  <div className="flex justify-center items-center py-16">
    <Spin size="large" />
  </div>
)

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Suspense fallback={PageFallback}>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/login" element={<AuthPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
              </Route>
              <Route
                path="/*"
                element={<WorkspaceLayout tools={toolsRegistry} buildRoutes={buildToolRoutes} />}
              />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
