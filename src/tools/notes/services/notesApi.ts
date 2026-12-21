import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type { NoteFolder, NoteItem, NotesStore } from '../types/notes'

export const notesApi = {
  async getStore(): Promise<NotesStore> {
    const res = await authHttp.get<ApiEnvelope<NotesStore>>('/notes/note/index')
    return res.data.data
  },

  async createFolder(name: string): Promise<NoteFolder> {
    const res = await authHttp.post<ApiEnvelope<NoteFolder>>('/notes/note/create-folder', { name })
    return res.data.data
  },

  async renameFolder(id: number, name: string): Promise<NoteFolder> {
    const res = await authHttp.post<ApiEnvelope<NoteFolder>>('/notes/note/rename-folder', { id, name })
    return res.data.data
  },

  async deleteFolder(id: number): Promise<void> {
    await authHttp.post('/notes/note/delete-folder', { id })
  },

  async saveNote(payload: {
    id?: number
    folderId: number
    title: string
    type?: 'markdown' | 'document' | 'sheet'
    content: string
    tags: string[]
    isPinned: boolean
  }): Promise<NoteItem> {
    const res = await authHttp.post<ApiEnvelope<NoteItem>>('/notes/note/save-note', {
      id: payload.id,
      folder_id: payload.folderId,
      title: payload.title,
      type: payload.type ?? 'markdown',
      content: payload.content,
      tags: payload.tags,
      is_pinned: payload.isPinned,
    })
    return res.data.data
  },

  async deleteNote(id: number): Promise<void> {
    await authHttp.post('/notes/note/delete-note', { id })
  },
}
