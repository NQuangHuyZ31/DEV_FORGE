// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CloudDualPaneExplorer } from '../components/CloudDualPaneExplorer'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudConnection } from '../types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key}:${JSON.stringify(opts)}` : key,
  }),
}))

vi.mock('../services/cloudConnectionsApi', () => ({
  cloudConnectionsApi: {
    browse: vi.fn(),
    transfer: vi.fn(),
    sync: vi.fn(),
    deleteRemote: vi.fn(),
    createFolder: vi.fn(),
    deleteFolder: vi.fn(),
    renameFile: vi.fn(),
    presign: vi.fn(),
    confirm: vi.fn(),
  },
}))

const conns: CloudConnection[] = [
  { provider: 'aws_s3', connected: true, account_username: 'my-bucket', metadata: {} },
  { provider: 'cloudinary', connected: true, account_username: 'my-cloud', metadata: {} },
  { provider: 'google_drive', connected: true, account_username: 'dev@gmail.com', metadata: {} },
  { provider: 'github', connected: true, account_username: 'NQuangHuyZ31', metadata: {} },
  { provider: 'sentry', connected: true, account_username: 'dev-forge-ik', metadata: {} },
]

describe('CloudDualPaneExplorer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('browses folders/files on both clouds and copies selected file left to right', async () => {
    vi.mocked(cloudConnectionsApi.browse)
      .mockResolvedValueOnce({
        folder: '',
        folders: [{ name: 'assets', path: 'assets' }],
        files: [
          {
            object_key: 'logo.png',
            name: 'logo.png',
            url: 'https://s3.example.com/logo.png',
            size_bytes: 2048,
            mime_type: 'image/png',
            updated_at: null,
          },
        ],
      })
      .mockResolvedValueOnce({ folder: '', folders: [], files: [] })
      .mockResolvedValueOnce({ folder: '', folders: [], files: [] })

    vi.mocked(cloudConnectionsApi.transfer).mockResolvedValue({
      transferred: 1,
      failed: 0,
      mode: 'copy',
    })

    render(<CloudDualPaneExplorer connections={conns} />)

    expect(await screen.findByText('assets')).toBeInTheDocument()
    expect(screen.getByText('logo.png')).toBeInTheDocument()

    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)

    const copyBtn = screen.getByRole('button', { name: /cloudExplorer\.copyL2R/i })
    fireEvent.click(copyBtn)

    await waitFor(() =>
      expect(cloudConnectionsApi.transfer).toHaveBeenCalledWith(
        expect.objectContaining({
          source_provider: 'aws_s3',
          target_provider: 'cloudinary',
          mode: 'copy',
        }),
      ),
    )
  })
})
