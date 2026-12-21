// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EditableCliOutput } from '../components/EditableCliOutput'

describe('EditableCliOutput', () => {
  it('toggles edit mode, tracks edited state, and resets back to generated value', () => {
    render(<EditableCliOutput value="chmod 755 /var/www" ariaLabel="cli-output" />)

    const textarea = screen.getByLabelText('cli-output') as HTMLTextAreaElement
    expect(textarea.readOnly).toBe(true)
    expect(textarea.value).toBe('chmod 755 /var/www')

    fireEvent.click(screen.getByRole('button', { name: /edit/i }))
    expect(textarea.readOnly).toBe(false)

    fireEvent.change(textarea, { target: { value: 'chmod 750 /var/www' } })
    expect(textarea.value).toBe('chmod 750 /var/www')
    expect(screen.getByText(/edited/i)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(textarea.value).toBe('chmod 755 /var/www')
    expect(textarea.readOnly).toBe(true)
  })
})
