import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { notesApi } from '../services/notesApi'
import type { NoteItem, NotesStore } from '../types/notes'
import { createNoteFolderInStore, loadNotesStore, saveNotesStore, upsertNoteInStore } from '../utils/notesStorage'

export function useNotes() {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const [store, setStore] = useState<NotesStore>(() => loadNotesStore())

  const updateStore = (next: NotesStore) => {
    setStore(next)
    saveNotesStore(next)
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void notesApi
      .getStore()
      .then((remote) => {
        if (active) updateStore(remote)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated])

  const createFolder = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void notesApi.createFolder(trimmed).then((folder) => {
        setStore((prev) => {
          const next = { ...prev, folders: [...prev.folders, folder] }
          saveNotesStore(next)
          return next
        })
      })
      return
    }
    updateStore(createNoteFolderInStore(store, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated && /^\d+$/.test(folderId)) void notesApi.renameFolder(Number(folderId), trimmed)
    updateStore({ ...store, folders: store.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)) })
  }

  const deleteFolder = (folderId: string) => {
    if (store.folders.length <= 1) return
    if (isAuthenticated && /^\d+$/.test(folderId)) void notesApi.deleteFolder(Number(folderId))
    const fallbackId = store.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    updateStore({
      folders: store.folders.filter((f) => f.id !== folderId),
      notes: store.notes.map((n) => (n.folderId === folderId ? { ...n, folderId: fallbackId } : n)),
    })
  }

  const saveNote = (payload: Omit<NoteItem, 'id' | 'updatedAt'> & { id?: string }, onSaved?: (saved: NoteItem) => void) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void notesApi
        .saveNote({ id: numericId, folderId: Number(payload.folderId), title: payload.title, content: payload.content, tags: payload.tags, isPinned: payload.isPinned })
        .then((saved) => {
          setStore((prev) => {
            const exists = prev.notes.some((n) => n.id === saved.id)
            const nextNotes = exists ? prev.notes.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...prev.notes]
            const next = { ...prev, notes: nextNotes }
            saveNotesStore(next)
            return next
          })
          onSaved?.(saved)
        })
      return
    }
    const { store: next, saved } = upsertNoteInStore(store, payload)
    updateStore(next)
    onSaved?.(saved)
  }

  const deleteNote = (noteId: string) => {
    if (isAuthenticated && /^\d+$/.test(noteId)) void notesApi.deleteNote(Number(noteId))
    updateStore({ ...store, notes: store.notes.filter((n) => n.id !== noteId) })
  }

  return {
    store,
    syncMode: isAuthenticated ? ('cloud' as const) : ('local' as const),
    createFolder,
    renameFolder,
    deleteFolder,
    saveNote,
    deleteNote,
  }
}
