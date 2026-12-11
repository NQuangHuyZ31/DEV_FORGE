// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Base64Tool } from '../Base64Tool'

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
  }

  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  }
})

afterEach(() => {
  cleanup()
})

function renderAt(path = '/base64') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Base64Tool />
    </MemoryRouter>,
  )
}

describe('Base64Tool', () => {
  it('renders Text / String view by default with Import and Export buttons', () => {
    renderAt('/base64')
    expect(screen.getByText('Base64 Multi-Format Suite')).toBeInTheDocument()
    expect(screen.getByText('Text / String')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Import/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Export/i })).toBeInTheDocument()
  })

  it('imports a .txt file into Text view', async () => {
    renderAt('/base64')
    const fileInput = screen.getByLabelText('Import text file') as HTMLInputElement
    const file = new File(['Hello Imported'], 'input.txt', { type: 'text/plain' })
    fireEvent.change(fileInput, { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByDisplayValue('Hello Imported')).toBeInTheDocument()
    })
  })

  it('renders File & Image, Hex Bytes, and JWT & Basic Auth submenu views', () => {
    renderAt('/base64/file')
    expect(screen.getByText('File / Image ➔ Base64 & Data URL')).toBeInTheDocument()
    cleanup()

    renderAt('/base64/hex')
    expect(screen.getByText('Hex Input')).toBeInTheDocument()
    cleanup()

    renderAt('/base64/token')
    expect(screen.getByText('JWT Token')).toBeInTheDocument()
    expect(screen.getByText('Header')).toBeInTheDocument()
    expect(screen.getByText('Payload')).toBeInTheDocument()
  })
})
