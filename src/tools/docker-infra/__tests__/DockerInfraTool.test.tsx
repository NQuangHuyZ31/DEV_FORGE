// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DockerInfraTool } from '../DockerInfraTool'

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
      <DockerInfraTool />
    </MemoryRouter>,
  )

describe('DockerInfraTool', () => {
  it('renders all 5 submenu views cleanly', () => {
    renderWithRoute('/docker-infra')
    expect(screen.getByText('Dockerfile Options')).toBeInTheDocument()

    cleanup()
    renderWithRoute('/docker-infra/compose')
    expect(screen.getByText('Docker Compose Services')).toBeInTheDocument()

    cleanup()
    renderWithRoute('/docker-infra/commands')
    expect(screen.getByText('Docker CLI Builder')).toBeInTheDocument()

    cleanup()
    renderWithRoute('/docker-infra/web-server')
    expect(screen.getByText('Web Server Config')).toBeInTheDocument()

    cleanup()
    renderWithRoute('/docker-infra/k8s-ci')
    expect(screen.getByText('Kubernetes & CI/CD Generator')).toBeInTheDocument()
  })
})
