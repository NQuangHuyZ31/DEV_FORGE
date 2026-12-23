// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DEFAULT_VIDEO_FILTERS } from '../configs/videoPresets'
import { buildFrameSequence } from '../utils/gifCanvasHelper'
import { VideoStudioTool } from '../VideoStudioTool'
import {
  buildCssFilterString,
  computeCropRect,
  computeOutputDimensions,
  formatDuration,
  formatVideoSize,
  isValidVideoFile,
  stripExtension,
} from '../utils/videoFormat'

describe('VideoStudioTool', () => {
  it('renders dropzone and header on /video-studio', () => {
    render(
      <MemoryRouter initialEntries={['/video-studio']}>
        <VideoStudioTool />
      </MemoryRouter>,
    )

    expect(screen.getByText('Video Studio')).toBeTruthy()
    expect(screen.getByText(/Click or drag a video file here/i)).toBeTruthy()
  })

  it('formats duration and file size properly', () => {
    expect(formatDuration(0)).toBe('00:00')
    expect(formatDuration(125)).toBe('02:05')
    expect(formatDuration(3661)).toBe('1:01:01')
    expect(formatVideoSize(512)).toBe('512 B')
    expect(formatVideoSize(2048)).toBe('2.0 KB')
    expect(formatVideoSize(5 * 1024 * 1024)).toBe('5.00 MB')
  })

  it('builds CSS filter string and computes crop/output dimensions', () => {
    expect(buildCssFilterString(DEFAULT_VIDEO_FILTERS)).toBe('none')
    expect(buildCssFilterString({ ...DEFAULT_VIDEO_FILTERS, brightness: 120, grayscale: 50 })).toBe(
      'brightness(120%) grayscale(50%)',
    )

    const crop = computeCropRect(1920, 1080, '1:1')
    expect(crop.sw).toBe(1080)
    expect(crop.sh).toBe(1080)
    expect(crop.sx).toBe(420)

    const out = computeOutputDimensions(1920, 1080, 720, 0)
    expect(out.width).toBe(1280)
    expect(out.height).toBe(720)
    const rotated = computeOutputDimensions(1920, 1080, null, 90)
    expect(rotated.width).toBe(1080)
    expect(rotated.height).toBe(1920)
    const clamped = computeOutputDimensions(8000, 4500, null, 0)
    expect(Math.max(clamped.width, clamped.height)).toBeLessThanOrEqual(4096)
  })

  it('validates video files and sanitizes download filenames', () => {
    expect(isValidVideoFile({ name: 'clip.mp4', type: 'video/mp4' })).toBe(true)
    expect(isValidVideoFile({ name: 'clip.webm', type: '' })).toBe(true)
    expect(isValidVideoFile({ name: 'malware.exe', type: 'application/x-msdownload' })).toBe(false)
    expect(stripExtension('my/bad:file*name?.mp4')).toBe('my_bad_file_name_')
  })

  it('orders GIF frames properly for normal, reverse, and boomerang modes', () => {
    const f = [new Uint8ClampedArray([1]), new Uint8ClampedArray([2]), new Uint8ClampedArray([3])]
    expect(buildFrameSequence(f, 'normal').map((x) => x[0])).toEqual([1, 2, 3])
    expect(buildFrameSequence(f, 'reverse').map((x) => x[0])).toEqual([3, 2, 1])
    expect(buildFrameSequence(f, 'boomerang').map((x) => x[0])).toEqual([1, 2, 3, 2])
  })
})
