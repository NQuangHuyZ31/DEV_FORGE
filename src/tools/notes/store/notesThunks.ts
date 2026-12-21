import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { notesApi } from '../services/notesApi'
import type { NoteFolder, NoteItem, NotesStore } from '../types/notes'

export const fetchNotesStore = createAsyncThunk<
  NotesStore,
  void,
  { rejectValue: string }
>('notes/fetchStore', async (_, { rejectWithValue }) => {
  try {
    return await notesApi.getStore()
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load notes'))
  }
})

export const createNoteFolder = createAsyncThunk<
  NoteFolder,
  string,
  { rejectValue: string }
>('notes/createFolder', async (name, { rejectWithValue }) => {
  try {
    return await notesApi.createFolder(name)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to create folder'))
  }
})

export const saveCloudNote = createAsyncThunk<
  NoteItem,
  { id?: number; folderId: number; title: string; type?: 'markdown' | 'document' | 'sheet'; content: string; tags: string[]; isPinned: boolean },
  { rejectValue: string }
>('notes/saveNote', async (payload, { rejectWithValue }) => {
  try {
    return await notesApi.saveNote(payload)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to save note'))
  }
})
