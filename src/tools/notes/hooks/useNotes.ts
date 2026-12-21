import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { notesApi } from '../services/notesApi'
import {
  removeCloudNote,
  removeCloudNoteFolder,
  renameCloudNoteFolder,
} from '../store/notesSlice'
import { createNoteFolder, fetchNotesStore, saveCloudNote } from '../store/notesThunks'
import type { NoteItem, NotesStore } from '../types/notes'
import { createNoteFolderInStore, loadNotesStore, saveNotesStore, upsertNoteInStore } from '../utils/notesStorage'

const EMPTY_CLOUD_STORE: NotesStore = { folders: [], notes: [] }

export function useNotes() {
  const isAuthenticated = Boolean(useContext(AuthContext)?.user)
  const dispatch = useAppDispatch()
  const cloudStore = useAppSelector((s) => s.notes?.store ?? EMPTY_CLOUD_STORE)
  const [guestStore, setGuestStore] = useState<NotesStore>(() => loadNotesStore())

  const store = isAuthenticated ? cloudStore : guestStore

  useEffect(() => {
    if (!isAuthenticated) return
    void dispatch(fetchNotesStore())
  }, [dispatch, isAuthenticated])

  const updateGuest = (next: NotesStore) => {
    setGuestStore(next)
    saveNotesStore(next)
  }

  const createFolder = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void dispatch(createNoteFolder(trimmed))
      return
    }
    updateGuest(createNoteFolderInStore(guestStore, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void notesApi.renameFolder(Number(folderId), trimmed)
      dispatch(renameCloudNoteFolder({ folderId, name: trimmed }))
      return
    }
    updateGuest({ ...guestStore, folders: guestStore.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)) })
  }

  const deleteFolder = (folderId: string) => {
    if (store.folders.length <= 1) return
    const fallbackId = store.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void notesApi.deleteFolder(Number(folderId))
      dispatch(removeCloudNoteFolder({ folderId, fallbackId }))
      return
    }
    updateGuest({
      folders: guestStore.folders.filter((f) => f.id !== folderId),
      notes: guestStore.notes.map((n) => (n.folderId === folderId ? { ...n, folderId: fallbackId } : n)),
    })
  }

  const saveNote = (payload: Omit<NoteItem, 'id' | 'updatedAt'> & { id?: string }, onSaved?: (saved: NoteItem) => void) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void dispatch(saveCloudNote({
        id: numericId,
        folderId: Number(payload.folderId),
        title: payload.title,
        type: payload.type ?? 'markdown',
        content: payload.content,
        tags: payload.tags,
        isPinned: payload.isPinned,
      })).then((res) => {
        if (saveCloudNote.fulfilled.match(res)) onSaved?.(res.payload)
      })
      return
    }
    const { store: next, saved } = upsertNoteInStore(guestStore, payload)
    updateGuest(next)
    onSaved?.(saved)
  }

  const deleteNote = (noteId: string) => {
    if (isAuthenticated && /^\d+$/.test(noteId)) {
      void notesApi.deleteNote(Number(noteId))
      dispatch(removeCloudNote(noteId))
      return
    }
    updateGuest({ ...guestStore, notes: guestStore.notes.filter((n) => n.id !== noteId) })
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
