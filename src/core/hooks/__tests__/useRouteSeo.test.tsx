// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import '@/core/i18n'
import { useRouteSeo } from '../useRouteSeo'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import type { ToolMetadata } from '@/core/types/tools'

const sampleTool: ToolMetadata = {
  id: 'image-studio',
  path: '/image-studio',
  code: 'F-10',
  name: 'Image & Favicon Studio',
  shortName: 'Image Studio',
  description: 'Compress images and create ICO favicons.',
  category: 'workspace',
  icon: 'PictureOutlined',
  tags: ['image', 'compress', 'webp'],
}

function SeoHarness({ pathname, tool, noIndex }: { pathname: string; tool?: ToolMetadata; noIndex?: boolean }) {
  useRouteSeo({ pathname, tool, noIndex })
  return <ToolHeader title={tool?.name ?? 'DevForge'} description={tool?.description ?? 'Desc'} />
}

afterEach(() => cleanup())

describe('useRouteSeo and ToolHeader', () => {
  it('sets dynamic title, description, canonical, og tags, and semantic h1 for a tool route', () => {
    render(<SeoHarness pathname="/image-studio" tool={sampleTool} />)

    expect(screen.getByRole('heading', { level: 1, name: 'Image & Favicon Studio' })).toBeInTheDocument()
    expect(document.title).toContain('Image')
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://dev-forge-pied.vercel.app/image-studio',
    )
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('index, follow')
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      'https://dev-forge-pied.vercel.app/image-studio',
    )
  })

  it('sets noindex, nofollow for auth routes when noIndex is true', () => {
    render(<SeoHarness pathname="/login" noIndex />)
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow')
  })
})
