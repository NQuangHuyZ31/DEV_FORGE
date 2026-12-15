import { useCloudSyncStore } from '@/core/hooks/useCloudSyncStore'
import { notesApi } from '../services/notesApi'
import type { NoteItem, NotesStore } from '../types/notes'
import { createNoteFolderInStore, loadNotesStore, saveNotesStore, upsertNoteInStore } from '../utils/notesStorage'

const EMPTY_CLOUD_STORE: NotesStore = { folders: [], notes: [] }

export function useNotes() {
  const { isAuthenticated, store, guestStore, updateGuestStore, updateCloudStore } =
    useCloudSyncStore<NotesStore>({
      emptyCloudStore: EMPTY_CLOUD_STORE,
      loadGuestStore: loadNotesStore,
      saveGuestStore: saveNotesStore,
      fetchCloudStore: () => notesApi.getStore(),
    })

  const createFolder = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void notesApi.createFolder(trimmed).then((folder) => {
        updateCloudStore((base) => ({ ...base, folders: [...base.folders, folder] }))
      })
      return
    }
    updateGuestStore(createNoteFolderInStore(guestStore, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const mapFolders = (folders: NotesStore['folders']) =>
      folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f))

    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void notesApi.renameFolder(Number(folderId), trimmed)
      updateCloudStore((base) => ({ ...base, folders: mapFolders(base.folders) }))
      return
    }
    updateGuestStore({ ...guestStore, folders: mapFolders(guestStore.folders) })
  }

  const deleteFolder = (folderId: string) => {
    if (store.folders.length <= 1) return
    const fallbackId = store.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    const removeFolder = (target: NotesStore): NotesStore => ({
      folders: target.folders.filter((f) => f.id !== folderId),
      notes: target.notes.map((n) => (n.folderId === folderId ? { ...n, folderId: fallbackId } : n)),
    })

    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void notesApi.deleteFolder(Number(folderId))
      updateCloudStore(removeFolder)
      return
    }
    updateGuestStore(removeFolder(guestStore))
  }

  const saveNote = (payload: Omit<NoteItem, 'id' | 'updatedAt'> & { id?: string }, onSaved?: (saved: NoteItem) => void) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void notesApi
        .saveNote({ id: numericId, folderId: Number(payload.folderId), title: payload.title, content: payload.content, tags: payload.tags, isPinned: payload.isPinned })
        .then((saved) => {
          updateCloudStore((base) => {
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
      updateCloudStore((base) => ({ ...base, notes: base.notes.filter((n) => n.id !== noteId) }))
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
