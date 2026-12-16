// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { DevOpsCliTool } from '../DevOpsCliTool'

beforeAll(() => {
  if (typeof window.ResizeObserver === 'undefined') {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
  if (typeof window.matchMedia !== 'function') {
    window.matchMedia = (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })
  }
})

afterEach(() => {
  cleanup()
})

const renderWithRoute = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <DevOpsCliTool />
    </MemoryRouter>,
  )

describe('DevOpsCliTool', () => {
  it('renders Cron & Crontab view on /devops-cli', () => {
    renderWithRoute('/devops-cli')
    expect(screen.getByText('Linux, Cron & SSH Suite')).toBeInTheDocument()
    expect(screen.getByText('Cron Expression Builder')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Daily 9 AM'))
    expect(screen.getByText(/at hour 9/)).toBeInTheDocument()
  })

  it('renders Linux chmod & Command Explainer view on /devops-cli/chmod', () => {
    renderWithRoute('/devops-cli/chmod')
    expect(screen.getByText('Linux Permission (chmod) Calculator')).toBeInTheDocument()
    expect(screen.getByText('Linux Command Explainer')).toBeInTheDocument()
    expect(screen.getByText('Octal: 755')).toBeInTheDocument()
  })

  it('renders SSH Key & Config view on /devops-cli/ssh', () => {
    renderWithRoute('/devops-cli/ssh')
    expect(screen.getByText('Browser WebCrypto SSH / PEM Keypair')).toBeInTheDocument()
    expect(screen.getByText('~/.ssh/config Builder')).toBeInTheDocument()
  })
})
