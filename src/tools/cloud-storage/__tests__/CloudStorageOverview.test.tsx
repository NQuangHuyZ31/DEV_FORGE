// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/core/i18n'
import { CloudStorageOverview } from '../components/CloudStorageOverview'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudConnection } from '../types'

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
      matches: false, media: query, onchange: null,
      addListener: () => {}, removeListener: () => {},
      addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
    })
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('CloudStorageOverview', () => {
  it('shows empty state when no cloud storage is connected', () => {
    render(<CloudStorageOverview connections={[]} />)
    expect(screen.getByText(/Connect at least one cloud provider/i)).toBeInTheDocument()
  })

  it('loads and displays stats and folder/file explorer for selected connected storage', async () => {
    const getStatsSpy = vi.spyOn(cloudConnectionsApi, 'getStats').mockResolvedValue({
      provider: 'google_drive',
      account_label: 'demo@gmail.com',
      used_bytes: 1048576,
      quota_bytes: 16106127360,
      file_count: 1,
      truncated: false,
      next_cursor: null,
      details: { trash_bytes: 0 },
      files: [
        {
          object_key: 'file-1',
          name: 'banner.png',
          url: 'https://drive.google.com/uc?id=file-1',
          size_bytes: 1048576,
          mime_type: 'image/png',
          updated_at: '2026-12-25T00:00:00Z',
        },
      ],
    })

    const browseSpy = vi.spyOn(cloudConnectionsApi, 'browse').mockResolvedValue({
      folder: '',
      folders: [{ name: 'Design', path: 'folder-1' }],
      files: [
        {
          object_key: 'file-1',
          name: 'banner.png',
          url: 'https://drive.google.com/uc?id=file-1',
          size_bytes: 1048576,
          mime_type: 'image/png',
          updated_at: '2026-12-25T00:00:00Z',
        },
      ],
    })

    const connections: CloudConnection[] = [
      { provider: 'google_drive', connected: true, account_username: 'demo@gmail.com', metadata: {} },
    ]

    render(<CloudStorageOverview connections={connections} />)

    await waitFor(() => {
      expect(getStatsSpy).toHaveBeenCalledWith('google_drive')
      expect(browseSpy).toHaveBeenCalledWith('google_drive', '')
      expect(screen.getByText('Design')).toBeInTheDocument()
      expect(screen.getByText('banner.png')).toBeInTheDocument()
      expect(screen.getAllByText('1.00 MB').length).toBeGreaterThan(0)
    })
  })
})
