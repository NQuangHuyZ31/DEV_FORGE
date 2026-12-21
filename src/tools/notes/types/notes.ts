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

export interface SheetMergeRange {
  startRow: number
  startCol: number
  endRow: number
  endCol: number
}

export interface SheetCellStyle {
  bold?: boolean
  italic?: boolean
  align?: 'left' | 'center' | 'right'
  bgColor?: string
  color?: string
}

export interface SheetTabData {
  id: string
  name: string
  rows: string[][]
  freezeHeader?: boolean
  wrapText?: boolean
  colWidths?: number[]
  merges?: SheetMergeRange[]
  styles?: Record<string, SheetCellStyle>
}

export interface WorkbookData {
  activeSheetId: string
  sheets: SheetTabData[]
}
