export interface NoteFolder {
  id: string
  name: string
  createdAt: string
}

export interface NoteItem {
  id: string
  folderId: string
  title: string
  content: string
  tags: string[]
  isPinned: boolean
  updatedAt: string
}

export interface NotesStore {
  folders: NoteFolder[]
  notes: NoteItem[]
}

export type NoteEditorMode = 'edit' | 'split' | 'preview'
