// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ImageDropzone } from '../components/ImageDropzone'

afterEach(() => cleanup())

describe('ImageDropzone', () => {
  it('invokes onFilesSelected only once per multi-file batch', () => {
    const onFilesSelected = vi.fn()
    const { container } = render(<ImageDropzone multiple onFilesSelected={onFilesSelected} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    const files = [
      new File(['a'], 'a.png', { type: 'image/png' }),
      new File(['b'], 'b.png', { type: 'image/png' }),
      new File(['c'], 'c.png', { type: 'image/png' }),
    ]

    fireEvent.change(input, { target: { files } })

    expect(onFilesSelected).toHaveBeenCalledTimes(1)
    expect(onFilesSelected.mock.calls[0][0]).toHaveLength(3)
  })
})
