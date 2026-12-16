// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { UrlEncoderTool } from '../UrlEncoderTool'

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
      <UrlEncoderTool />
    </MemoryRouter>,
  )

describe('UrlEncoderTool', () => {
  it('renders Encoder / Decoder view with Batch Lines and Form Space (+) toggles', () => {
    renderWithRoute('/url-encoder')
    expect(screen.getByText('URL & Query Suite')).toBeInTheDocument()

    const formSwitch = screen.getByRole('switch', { name: 'Space as +' })
    fireEvent.click(formSwitch)
    expect(formSwitch).toHaveAttribute('aria-checked', 'true')

    const batchSwitch = screen.getByRole('switch', { name: 'Batch Line Mode' })
    fireEvent.click(batchSwitch)
    expect(batchSwitch).toHaveAttribute('aria-checked', 'true')
  })

  it('renders URL Parser & Query view on /url-encoder/parser', () => {
    renderWithRoute('/url-encoder/parser')
    expect(screen.getByText('URL Components')).toBeInTheDocument()
    expect(screen.getByText('Query Parameters')).toBeInTheDocument()
    expect(screen.getByText('Sort A–Z')).toBeInTheDocument()
  })

  it('renders UTM & QR Builder view on /url-encoder/utm with download actions', () => {
    renderWithRoute('/url-encoder/utm')
    expect(screen.getByText('UTM Campaign Parameters')).toBeInTheDocument()
    expect(screen.getByText('Generated Campaign URL & QR')).toBeInTheDocument()
    expect(screen.getByText('Newsletter')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download PNG/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download SVG/ })).toBeInTheDocument()
  })

  it('renders QR Code Generator view on /url-encoder/qr and switches content modes', () => {
    renderWithRoute('/url-encoder/qr')
    expect(screen.getByText('QR Content & Style')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download PNG/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download SVG/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copy Payload/ })).toBeInTheDocument()

    fireEvent.click(screen.getByText('WiFi'))
    expect(screen.getByPlaceholderText('MyWiFi')).toBeInTheDocument()
  })
})
