import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/core/context/AuthContext'
import { ThemeProvider } from '@/core/context/ThemeContext'
import { AuthCallbackPage } from '@/core/components/auth/AuthCallbackPage'
import { AuthPage } from '@/core/components/auth/AuthPage'
import { GuestOnly } from '@/core/components/auth/GuestOnly'
import { PublicLayout } from '@/core/components/layout/PublicLayout'
import { WorkspaceLayout } from '@/core/components/layout/WorkspaceLayout'
import { toolsRegistry } from '@/tools/registry'
import { buildToolRoutes } from '@/tools/routes'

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
                    <AuthPage />
                  </GuestOnly>
                }
              />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
            </Route>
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
