// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { EditableOutput } from '@/core/components/common/EditableOutput'

vi.mock('@/core/components/common/CodeEditor', () => ({
  CodeEditor: ({ value, readOnly, onChange }: { value: string; readOnly?: boolean; onChange?: (v: string) => void }) => (
    <textarea
      aria-label="mock-code-editor"
      value={value}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}))

describe('EditableOutput', () => {
  it('supports editing, resetting, and syncing prop updates in textarea mode', () => {
    const { rerender } = render(
      <EditableOutput value="chmod 755 /var/www" ariaLabel="cli-output" filename="run.sh" />,
    )
    const input = screen.getByLabelText('cli-output') as HTMLTextAreaElement
    expect(input.readOnly).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /edit/i }))
    expect(input.readOnly).toBe(false)

    fireEvent.change(input, { target: { value: 'chmod 644 /var/www' } })
    expect(screen.getByText(/edited/i)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(input.value).toBe('chmod 755 /var/www')

    rerender(<EditableOutput value="ls -la" ariaLabel="cli-output" filename="run.sh" />)
    expect(input.value).toBe('ls -la')
  })

  it('supports editing in code variant', () => {
    render(<EditableOutput variant="code" value="server { listen 80; }" filename="site.conf" />)
    const editor = screen.getByLabelText('mock-code-editor') as HTMLTextAreaElement
    expect(editor.readOnly).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /edit/i }))
    fireEvent.change(editor, { target: { value: 'server { listen 443; }' } })
    expect(editor.value).toBe('server { listen 443; }')
    expect(screen.getByText(/edited/i)).toBeTruthy()
  })
})
