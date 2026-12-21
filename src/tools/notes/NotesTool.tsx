import React, { Suspense, lazy, useMemo, useState } from 'react'
import { Col, Row, Spin, Tag, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { NoteEditorPanel } from './components/NoteEditorPanel'
import { NoteFolderSidebar } from './components/NoteFolderSidebar'
import { NoteListPanel } from './components/NoteListPanel'
import { useNotes } from './hooks/useNotes'
import type { NoteItem, NoteType } from './types/notes'
import { createEmptyWorkbook, serializeWorkbook } from './utils/excelIo'

const LazySheetEditorPanel = lazy(() =>
  import('./components/SheetEditorPanel').then((m) => ({ default: m.SheetEditorPanel })),
)

const LazyDocumentEditorPanel = lazy(() =>
  import('./components/DocumentEditorPanel').then((m) => ({ default: m.DocumentEditorPanel })),
)

export const NotesTool: React.FC = () => {
  const { t } = useTranslation()
  const { store, syncMode, createFolder, renameFolder, deleteFolder, saveNote, deleteNote } = useNotes()
  const firstNote = store.notes[0]
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | undefined>(firstNote?.id)
  const [title, setTitle] = useState(firstNote?.title ?? 'Untitled Note')
  const [noteType, setNoteType] = useState<NoteType>(firstNote?.type ?? 'markdown')
  const [content, setContent] = useState(firstNote?.content ?? '')
  const [folderId, setFolderId] = useState(firstNote?.folderId ?? store.folders[0]?.id ?? 'default')
  const [tagsText, setTagsText] = useState(firstNote?.tags.join(', ') ?? '')
  const [isPinned, setIsPinned] = useState(firstNote?.isPinned ?? false)

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.notes.filter((n) => {
      const folderMatch =
        activeFilter === 'all' || (activeFilter === 'pinned' ? n.isPinned : n.folderId === activeFilter)
      const queryMatch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      return folderMatch && queryMatch
    })
  }, [store.notes, activeFilter, search])

  const loadNote = (note: NoteItem) => {
    setSelectedId(note.id)
    setTitle(note.title)
    setNoteType(note.type ?? 'markdown')
    setContent(note.content)
    setFolderId(note.folderId)
    setTagsText(note.tags.join(', '))
    setIsPinned(note.isPinned)
  }

  const handleNewNote = (type: NoteType = 'markdown') => {
    const targetFolder = activeFilter !== 'all' && activeFilter !== 'pinned' ? activeFilter : (store.folders[0]?.id ?? 'default')
    setSelectedId(undefined)
    setNoteType(type)
    setTitle(type === 'sheet' ? 'New Spreadsheet' : type === 'document' ? 'New Document' : 'New Note')
    setContent(type === 'sheet' ? serializeWorkbook(createEmptyWorkbook()) : type === 'document' ? '<p></p>' : '')
    setFolderId(targetFolder)
    setTagsText('')
    setIsPinned(false)
  }

  const handleSave = () => {
    const tags = tagsText.split(',').map((t) => t.trim()).filter(Boolean)
    const targetFolderId = store.folders.some((f) => f.id === folderId) ? folderId : (store.folders[0]?.id ?? 'default')
    saveNote({ id: selectedId, folderId: targetFolderId, title, type: noteType, content, tags, isPinned }, (saved) => {
      setSelectedId(saved.id)
      message.success(t('notes.savedToast'))
    })
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.notes.title')}
        description={t('toolMeta.notes.desc')}
        extra={
          <Tag color={syncMode === 'cloud' ? 'green' : 'default'} style={{ alignSelf: 'center', marginInlineEnd: 0 }}>
            {syncMode === 'cloud' ? t('notes.cloudSynced') : t('notes.localStorage')}
          </Tag>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={6}>
          <div className="flex flex-col gap-4">
            <NoteFolderSidebar
              folders={store.folders}
              notes={store.notes}
              activeFilter={activeFilter}
              onSelectFilter={setActiveFilter}
              onCreateFolder={createFolder}
              onRenameFolder={renameFolder}
              onDeleteFolder={deleteFolder}
            />
            <NoteListPanel
              notes={filteredNotes}
              selectedNoteId={selectedId ?? null}
              search={search}
              onSearchChange={setSearch}
              onSelectNote={loadNote}
              onNewNote={handleNewNote}
            />
          </div>
        </Col>

        <Col xs={24} lg={18}>
          {noteType === 'sheet' ? (
            <Suspense fallback={<div className="flex justify-center py-12"><Spin /></div>}>
              <LazySheetEditorPanel
                noteId={selectedId}
                title={title}
                content={content}
                folderId={store.folders.some((f) => f.id === folderId) ? folderId : (store.folders[0]?.id ?? 'default')}
                tagsText={tagsText}
                isPinned={isPinned}
                folders={store.folders}
                onTitleChange={setTitle}
                onContentChange={setContent}
                onFolderChange={setFolderId}
                onTagsTextChange={setTagsText}
                onPinnedChange={setIsPinned}
                onSave={handleSave}
                onDelete={selectedId ? () => { deleteNote(selectedId); handleNewNote() } : undefined}
              />
            </Suspense>
          ) : noteType === 'document' ? (
            <Suspense fallback={<div className="flex justify-center py-12"><Spin /></div>}>
              <LazyDocumentEditorPanel
                noteId={selectedId}
                title={title}
                content={content}
                folderId={store.folders.some((f) => f.id === folderId) ? folderId : (store.folders[0]?.id ?? 'default')}
                tagsText={tagsText}
                isPinned={isPinned}
                folders={store.folders}
                onTitleChange={setTitle}
                onContentChange={setContent}
                onFolderChange={setFolderId}
                onTagsTextChange={setTagsText}
                onPinnedChange={setIsPinned}
                onSave={handleSave}
                onDelete={selectedId ? () => { deleteNote(selectedId); handleNewNote() } : undefined}
              />
            </Suspense>
          ) : (
            <NoteEditorPanel
              noteId={selectedId}
              title={title}
              content={content}
              folderId={store.folders.some((f) => f.id === folderId) ? folderId : (store.folders[0]?.id ?? 'default')}
              tagsText={tagsText}
              isPinned={isPinned}
              folders={store.folders}
              onTitleChange={setTitle}
              onContentChange={setContent}
              onFolderChange={setFolderId}
              onTagsTextChange={setTagsText}
              onPinnedChange={setIsPinned}
              onSave={handleSave}
              onDelete={selectedId ? () => { deleteNote(selectedId); handleNewNote() } : undefined}
            />
          )}
        </Col>
      </Row>
    </div>
  )
}
