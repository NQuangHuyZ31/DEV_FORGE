export type NoteType = 'markdown' | 'document' | 'sheet'

export interface NoteFolder {
  id: string
  name: string
  createdAt: string
}

export interface NoteItem {
  id: string
  folderId: string
  title: string
  type?: NoteType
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

export interface SheetTabData {
  id: string
  name: string
  rows: string[][]
  freezeHeader?: boolean
}

export interface WorkbookData {
  activeSheetId: string
  sheets: SheetTabData[]
}
