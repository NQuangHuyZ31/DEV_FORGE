// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BeforeAfterSlider } from '../components/BeforeAfterSlider'

describe('BeforeAfterSlider', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders before and after labels and updates split clipPath on pointer drag', () => {
    render(
      <BeforeAfterSlider
        beforeUrl="blob:before"
        afterUrl="blob:after"
        beforeLabel="Original"
        afterLabel="Edited"
      />,
    )

    expect(screen.getAllByText('Original').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Edited').length).toBeGreaterThanOrEqual(2)

    const region = screen.getByRole('group', { name: 'Before and after comparison' })
    vi.spyOn(region, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 340,
      right: 200,
      bottom: 340,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })

    fireEvent.pointerDown(region, { clientX: 150 })
    const beforeImg = screen.getByAltText('Original')
    expect(beforeImg.parentElement?.style.clipPath).toBe('inset(0 25% 0 0)')
  })
})
