import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/core/context/AuthContext'
import { ThemeProvider } from '@/core/context/ThemeContext'
import { GuestOnly } from '@/core/components/auth/GuestOnly'
import { PublicLayout } from '@/core/components/layout/PublicLayout'
import { WorkspaceLayout } from '@/core/components/layout/WorkspaceLayout'
import { toolsRegistry } from '@/tools/registry'
import { buildToolRoutes } from '@/tools/routes'

const LazyAuthPage = lazy(() =>
  import('@/core/components/auth/AuthPage').then((m) => ({ default: m.AuthPage })),
)
const LazyAuthCallbackPage = lazy(() =>
  import('@/core/components/auth/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
)
const LazyAdminLayout = lazy(() =>
  import('@/admin/layout/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route
                path="/login"
                element={
                  <GuestOnly>
                    <Suspense fallback={null}>
                      <LazyAuthPage />
                    </Suspense>
                  </GuestOnly>
                }
              />
              <Route
                path="/auth/callback"
                element={
                  <Suspense fallback={null}>
                    <LazyAuthCallbackPage />
                  </Suspense>
                }
              />
            </Route>
            <Route
              path="/admin/*"
              element={
                <Suspense fallback={null}>
                  <LazyAdminLayout />
                </Suspense>
              }
            />
            <Route
              path="/*"
              element={<WorkspaceLayout tools={toolsRegistry} buildRoutes={buildToolRoutes} />}
            />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
