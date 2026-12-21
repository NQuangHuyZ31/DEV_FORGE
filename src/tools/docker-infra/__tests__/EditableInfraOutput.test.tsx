// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@/core/i18n'
import { EditableInfraOutput } from '../components/EditableInfraOutput'

vi.mock('@/core/components/common/CodeEditor', () => ({
  CodeEditor: ({ value, readOnly, onChange }: { value: string; readOnly?: boolean; onChange?: (v: string) => void }) => (
    <textarea
      aria-label="infra-editor"
      readOnly={readOnly}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}))

afterEach(() => cleanup())

describe('EditableInfraOutput', () => {
  it('toggles edit mode, allows modifying generated output, and resets cleanly', () => {
    render(<EditableInfraOutput value="server { listen 80; }" filename="site.conf" />)

    const textarea = screen.getByLabelText('infra-editor') as HTMLTextAreaElement
    expect(textarea).toHaveAttribute('readonly')

    fireEvent.click(screen.getByRole('button', { name: /Edit/i }))
    expect(screen.getByRole('button', { name: /Done/i })).toBeInTheDocument()
    expect(textarea).not.toHaveAttribute('readonly')

    fireEvent.change(textarea, { target: { value: 'server { listen 443; }' } })

    expect(screen.getByText('Edited')).toBeInTheDocument()
    expect(textarea.value).toBe('server { listen 443; }')

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }))
    expect(screen.queryByText('Edited')).toBeNull()
    expect(textarea.value).toBe('server { listen 80; }')
  })
})
