// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { createAppStore } from '@/core/store/store'
import { DeployHubTool } from '../DeployHubTool'
import { EnvVarsPanel } from '../components/EnvVarsPanel'

vi.mock('@/core/hooks/useAuth', () => ({
  useAuth: () => ({ user: null }),
}))

describe('DeployHubTool', () => {
  it('shows login prompt when user is not authenticated on /deploy-hub', () => {
    render(
      <Provider store={createAppStore()}>
        <MemoryRouter initialEntries={['/deploy-hub']}>
          <DeployHubTool />
        </MemoryRouter>
      </Provider>,
    )

    expect(screen.getByText('Vercel')).toBeTruthy()
    expect(screen.getByText('Netlify')).toBeTruthy()
    expect(screen.getByText('Cloudflare Pages')).toBeTruthy()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeTruthy()
  })

  it('renders env vars and masks secret entries in EnvVarsPanel', () => {
    render(
      <EnvVarsPanel
        loading={false}
        envVars={[
          { id: '1', key: 'VITE_API_URL', value: 'https://api.dev.io', masked: false, targets: ['production'] },
          { id: '2', key: 'SECRET_KEY', value: null, masked: true, targets: ['production', 'preview'] },
        ]}
      />,
    )

    expect(screen.getByText('VITE_API_URL')).toBeTruthy()
    expect(screen.getByText('SECRET_KEY')).toBeTruthy()
    expect(screen.getByText(/masked by provider/i)).toBeTruthy()
  })
})
