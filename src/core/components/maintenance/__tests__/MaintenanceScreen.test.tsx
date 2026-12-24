// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MaintenanceScreen } from '../MaintenanceScreen'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}))

describe('MaintenanceScreen', () => {
  it('renders maintenance details, countdown, reload button, and hides any admin login link', () => {
    const onReload = vi.fn()
    const futureIso = new Date(Date.now() + 3600_000).toISOString()

    render(
      <MaintenanceScreen
        settings={{
          enabled: true,
          title: 'Scheduled Upgrade',
          message: 'Back shortly.',
          estimated_end_at: futureIso,
          allow_admin_bypass: true,
        }}
        onReload={onReload}
      />,
    )

    expect(screen.getByText('Scheduled Upgrade')).toBeInTheDocument()
    expect(screen.getByText('Back shortly.')).toBeInTheDocument()
    expect(screen.getByText('maintenance.days')).toBeInTheDocument()
    expect(screen.queryByText(/login|admin/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /maintenance\.reload/i }))
    expect(onReload).toHaveBeenCalledTimes(1)
  })
})
