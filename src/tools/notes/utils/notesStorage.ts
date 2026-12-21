import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { getJsonStorageItem, setJsonStorageItem } from '@/core/utils/storage'
import type { NoteItem, NotesStore } from '../types/notes'

const NOTES_STORAGE_KEY = 'devforge:notes:store:v1'

const DEFAULT_STORE: NotesStore = {
  folders: [{ id: 'default', name: 'General', createdAt: new Date(0).toISOString() }],
  notes: [
    {
      id: 'welcome-note',
      folderId: 'default',
      title: 'Welcome to DevForge Notes',
      content: '# Quick Notes\n\nWrite **Markdown** snippets, commands, or checklists.\n\n- Organize with folders\n- Pin important notes\n- Sync to cloud when signed in',
      tags: ['welcome', 'markdown'],
      isPinned: true,
      updatedAt: new Date(0).toISOString(),
    },
  ],
}

export function loadNotesStore(): NotesStore {
  const parsed = getJsonStorageItem<Partial<NotesStore>>(NOTES_STORAGE_KEY, DEFAULT_STORE)
  return {
    folders: Array.isArray(parsed.folders) && parsed.folders.length > 0 ? parsed.folders : DEFAULT_STORE.folders,
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
  }
}

export function saveNotesStore(store: NotesStore): void {
  setJsonStorageItem(NOTES_STORAGE_KEY, store)
}

export function createNoteFolderInStore(store: NotesStore, name: string): NotesStore {
  const trimmed = name.trim()
  if (!trimmed) return store
  return {
    ...store,
    folders: [...store.folders, { id: `nfld-${Date.now()}`, name: trimmed, createdAt: new Date().toISOString() }],
  }
}

export function upsertNoteInStore(
  store: NotesStore,
  payload: Omit<NoteItem, 'id' | 'updatedAt'> & { id?: string },
): { store: NotesStore; saved: NoteItem } {
  const now = new Date().toISOString()
  const existingIdx = payload.id ? store.notes.findIndex((n) => n.id === payload.id) : -1
  const saved: NoteItem = {
    id: existingIdx >= 0 ? (payload.id as string) : `note-${Date.now()}`,
    folderId: payload.folderId,
    title: payload.title.trim() || 'Untitled Note',
    type: payload.type ?? 'markdown',
    content: payload.content,
    tags: payload.tags,
    isPinned: payload.isPinned,
    updatedAt: now,
  }
  const nextNotes =
    existingIdx >= 0
      ? store.notes.map((n, i) => (i === existingIdx ? saved : n))
      : [saved, ...store.notes]
  return { store: { ...store, notes: nextNotes }, saved }
}

export function renderSafeMarkdown(markdown: string): string {
  const html = marked.parse(markdown || '', { async: false })
  return DOMPurify.sanitize(typeof html === 'string' ? html : '')
}
