// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/core/i18n'
import { feedbackApi } from '@/core/services/feedback/feedbackApi'
import { FeedbackModal } from '../FeedbackModal'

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

describe('FeedbackModal', () => {
  it('submits guest feedback with current page path', async () => {
    const submitSpy = vi.spyOn(feedbackApi, 'submit').mockResolvedValue({
      id: 1,
      type: 'support',
      subject: 'Need help with S3',
      message: 'Presign URL returns 403 on bucket.',
      contact_email: 'dev@example.com',
      page_path: '/cloud-storage',
      status: 'open',
      admin_reply: null,
      replied_at: null,
      created_at: '2026-12-29T00:00:00Z',
    })
    const onClose = vi.fn()

    render(
      <FeedbackModal
        open
        isAuthenticated={false}
        currentPath="/cloud-storage"
        onClose={onClose}
      />,
    )

    fireEvent.change(screen.getByPlaceholderText(/Short summary/i), { target: { value: 'Need help with S3' } })
    fireEvent.change(screen.getByPlaceholderText(/Describe the issue/i), { target: { value: 'Presign URL returns 403 on bucket.' } })
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'dev@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Submit/i }))

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        {
          type: 'support',
          subject: 'Need help with S3',
          message: 'Presign URL returns 403 on bucket.',
          contact_email: 'dev@example.com',
          page_path: '/cloud-storage',
        },
        false,
      )
      expect(onClose).toHaveBeenCalled()
    })
  })
})
