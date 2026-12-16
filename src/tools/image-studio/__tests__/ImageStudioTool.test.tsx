// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ImageStudioTool } from '../ImageStudioTool'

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
      <ImageStudioTool />
    </MemoryRouter>,
  )

describe('ImageStudioTool', () => {
  it('renders Compress & Batch Convert view on /image-studio', () => {
    renderWithRoute('/image-studio')
    expect(screen.getByText('Image & Favicon Studio')).toBeInTheDocument()
    expect(screen.getByText('Compression & Resize Settings')).toBeInTheDocument()
    expect(screen.getByText('1920px')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Keep smaller original' })).toBeInTheDocument()
  })

  it('renders Crop, Filters & Watermark view on /image-studio/editor', () => {
    renderWithRoute('/image-studio/editor')
    expect(screen.getByText('Crop, Transform & Effects')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Shape Mask' })).toBeInTheDocument()
    expect(screen.getByText('Align & Zoom Image')).toBeInTheDocument()
    expect(screen.getByText('4K')).toBeInTheDocument()
    expect(screen.getByText('Vivid Pop')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Watermark text (e.g. © DevForge)')).toBeInTheDocument()
  })

  it('renders Frame & Image Creator view on /image-studio/frame and switches to Create New Image', () => {
    renderWithRoute('/image-studio/frame')
    expect(screen.getByText('Mockup / Generated Image Preview')).toBeInTheDocument()
    expect(screen.getByText('Align & Zoom Image')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Create New Image'))
    expect(screen.getByText('OG Cover (1200×630)')).toBeInTheDocument()
  })

  it('renders Favicon & ICO Suite and Base64 & SVG views', () => {
    renderWithRoute('/image-studio/favicon')
    expect(screen.getByText('Favicon & ICO Generator')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download Suite/ })).toBeInTheDocument()

    cleanup()
    renderWithRoute('/image-studio/base64')
    expect(screen.getByText('Image ↔ Base64 / Data URI')).toBeInTheDocument()
    expect(screen.getByText('SVG → PNG / WebP Rasterizer')).toBeInTheDocument()
  })
})
