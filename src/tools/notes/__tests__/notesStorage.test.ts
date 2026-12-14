// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { createNoteFolderInStore, renderSafeMarkdown, upsertNoteInStore } from '../utils/notesStorage'

describe('Notes Storage & Markdown Utilities', () => {
  it('creates folders and saves/updates notes in store', () => {
    const base = { folders: [{ id: 'default', name: 'General', createdAt: '' }], notes: [] }
    const withFolder = createNoteFolderInStore(base, 'Backend')
    expect(withFolder.folders).toHaveLength(2)

    const { store, saved } = upsertNoteInStore(withFolder, {
      folderId: withFolder.folders[1].id,
      title: 'Docker Tips',
      content: 'Use multi-stage builds',
      tags: ['docker'],
      isPinned: true,
    })
    expect(store.notes).toHaveLength(1)
    expect(saved.title).toBe('Docker Tips')
    expect(saved.isPinned).toBe(true)
  })

  it('renders Markdown to sanitized HTML without script tags', () => {
    const html = renderSafeMarkdown('# Title\n\n<script>alert(1)</script>\n\n**Bold**')
    expect(html).toContain('<h1>Title</h1>')
    expect(html).toContain('<strong>Bold</strong>')
    expect(html).not.toContain('<script>')
  })
})
