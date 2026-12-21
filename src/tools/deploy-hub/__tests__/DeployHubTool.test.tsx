// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { createAppStore } from '@/core/store/store'
import { DeployHubTool } from '../DeployHubTool'
import { EnvVarsPanel } from '../components/EnvVarsPanel'
import { ProjectSettingsPanel } from '../components/ProjectSettingsPanel'
import { UsagePlanCard } from '../components/UsagePlanCard'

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

  it('renders build config and domains in ProjectSettingsPanel', () => {
    render(
      <ProjectSettingsPanel
        loading={false}
        settings={{
          id: 'prj_1',
          name: 'devforge-web',
          framework: 'vite',
          node_version: '20.x',
          build_command: 'npm run build',
          install_command: 'npm ci',
          output_directory: 'dist',
          root_directory: null,
          production_branch: 'main',
          repo: 'NQuangHuyZ31/DEV_FORGE',
          primary_url: 'https://devforge.app',
          created_at: null,
          updated_at: null,
          domains: [
            { name: 'devforge.app', type: 'custom', verified: true, ssl: true, redirect: null },
          ],
        }}
      />,
    )

    expect(screen.getByText('devforge-web')).toBeTruthy()
    expect(screen.getByText('npm run build')).toBeTruthy()
    expect(screen.getByText('devforge.app')).toBeTruthy()
    expect(screen.getByText('SSL')).toBeTruthy()
  })

  it('renders plan, formatted metrics, and note in UsagePlanCard', () => {
    render(
      <UsagePlanCard
        usage={{
          provider: 'netlify',
          plan: 'Starter',
          account_name: 'my-team',
          metrics: [
            { key: 'bandwidth', label: 'Bandwidth', used: 2 * 1024 ** 3, limit: 100 * 1024 ** 3, unit: 'bytes', note: null },
            { key: 'build_minutes', label: 'Build Minutes', used: 45, limit: 300, unit: 'minutes', note: null },
          ],
          note: 'Sample quota note',
        }}
      />,
    )

    expect(screen.getByText(/Starter/)).toBeTruthy()
    expect(screen.getByText('2.00 GB / 100.00 GB')).toBeTruthy()
    expect(screen.getByText('45 min / 300 min')).toBeTruthy()
    expect(screen.getByText('Sample quota note')).toBeTruthy()
  })
})
