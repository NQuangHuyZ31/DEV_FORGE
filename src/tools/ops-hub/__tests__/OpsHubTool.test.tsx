// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { OpsHubTool } from '../OpsHubTool'

vi.mock('../services/opsApi', () => ({
  opsApi: {
    listMonitors: vi.fn().mockResolvedValue([]),
    sentryStatus: vi.fn().mockResolvedValue({ connected: false, org_slug: null, base_url: null }),
    listWebhooks: vi.fn().mockResolvedValue([]),
  },
}))

describe('OpsHubTool', () => {
  it('renders Uptime & SSL monitor view on /ops-hub', () => {
    render(
      <MemoryRouter initialEntries={['/ops-hub']}>
        <OpsHubTool />
      </MemoryRouter>,
    )

    expect(screen.getByText('Ops Monitor & Alerts')).toBeTruthy()
    expect(screen.getByText(/Add Website \/ Endpoint/i)).toBeTruthy()
  })

  it('renders Sentry connection view on /ops-hub/sentry', () => {
    render(
      <MemoryRouter initialEntries={['/ops-hub/sentry']}>
        <OpsHubTool />
      </MemoryRouter>,
    )

    expect(screen.getByText(/Connect Sentry/i)).toBeTruthy()
  })

  it('renders Webhooks view on /ops-hub/webhooks', () => {
    render(
      <MemoryRouter initialEntries={['/ops-hub/webhooks']}>
        <OpsHubTool />
      </MemoryRouter>,
    )

    expect(screen.getByText(/Send Test \/ Custom Alert/i)).toBeTruthy()
  })
})
