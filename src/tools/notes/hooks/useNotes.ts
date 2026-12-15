import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { notesApi } from '../services/notesApi'
import type { NoteItem, NotesStore } from '../types/notes'
import { createNoteFolderInStore, loadNotesStore, saveNotesStore, upsertNoteInStore } from '../utils/notesStorage'

const EMPTY_CLOUD_STORE: NotesStore = { folders: [], notes: [] }

export function useNotes() {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const [guestStore, setGuestStore] = useState<NotesStore>(() => loadNotesStore())
  const [cloudStore, setCloudStore] = useState<NotesStore | null>(null)

  const store = isAuthenticated ? (cloudStore ?? EMPTY_CLOUD_STORE) : guestStore

  const updateGuestStore = (next: NotesStore) => {
    setGuestStore(next)
    saveNotesStore(next)
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void notesApi
      .getStore()
      .then((remote) => {
        if (active) setCloudStore(remote)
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
        setCloudStore((prev) => {
          const base = prev ?? EMPTY_CLOUD_STORE
          return { ...base, folders: [...base.folders, folder] }
        })
      })
      return
    }
    updateGuestStore(createNoteFolderInStore(guestStore, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void notesApi.renameFolder(Number(folderId), trimmed)
      setCloudStore((prev) => {
        const base = prev ?? EMPTY_CLOUD_STORE
        return { ...base, folders: base.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)) }
      })
      return
    }
    updateGuestStore({ ...guestStore, folders: guestStore.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)) })
  }

  const deleteFolder = (folderId: string) => {
    if (store.folders.length <= 1) return
    const fallbackId = store.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void notesApi.deleteFolder(Number(folderId))
      setCloudStore((prev) => {
        const base = prev ?? EMPTY_CLOUD_STORE
        return {
          folders: base.folders.filter((f) => f.id !== folderId),
          notes: base.notes.map((n) => (n.folderId === folderId ? { ...n, folderId: fallbackId } : n)),
        }
      })
      return
    }
    updateGuestStore({
      folders: guestStore.folders.filter((f) => f.id !== folderId),
      notes: guestStore.notes.map((n) => (n.folderId === folderId ? { ...n, folderId: fallbackId } : n)),
    })
  }

  const saveNote = (payload: Omit<NoteItem, 'id' | 'updatedAt'> & { id?: string }, onSaved?: (saved: NoteItem) => void) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void notesApi
        .saveNote({ id: numericId, folderId: Number(payload.folderId), title: payload.title, content: payload.content, tags: payload.tags, isPinned: payload.isPinned })
        .then((saved) => {
          setCloudStore((prev) => {
            const base = prev ?? EMPTY_CLOUD_STORE
            const exists = base.notes.some((n) => n.id === saved.id)
            const nextNotes = exists ? base.notes.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...base.notes]
            return { ...base, notes: nextNotes }
          })
          onSaved?.(saved)
        })
      return
    }
    const { store: next, saved } = upsertNoteInStore(guestStore, payload)
    updateGuestStore(next)
    onSaved?.(saved)
  }

  const deleteNote = (noteId: string) => {
    if (isAuthenticated && /^\d+$/.test(noteId)) {
      void notesApi.deleteNote(Number(noteId))
      setCloudStore((prev) => {
        const base = prev ?? EMPTY_CLOUD_STORE
        return { ...base, notes: base.notes.filter((n) => n.id !== noteId) }
      })
      return
    }
    updateGuestStore({ ...guestStore, notes: guestStore.notes.filter((n) => n.id !== noteId) })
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
