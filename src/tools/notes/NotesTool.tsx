import React, { Suspense, lazy } from 'react'
import { Col, Row, Spin, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { NoteEditorPanel } from './components/NoteEditorPanel'
import { NoteFolderSidebar } from './components/NoteFolderSidebar'
import { NoteListPanel } from './components/NoteListPanel'
import { useNoteWorkspace } from './hooks/useNoteWorkspace'

const LazySheetEditorPanel = lazy(() =>
  import('./components/SheetEditorPanel').then((m) => ({ default: m.SheetEditorPanel })),
)

const LazyDocumentEditorPanel = lazy(() =>
  import('./components/DocumentEditorPanel').then((m) => ({ default: m.DocumentEditorPanel })),
)

export const NotesTool: React.FC = () => {
  const { t } = useTranslation()
  const ws = useNoteWorkspace()

  const statusTagColor = ws.saveStatus === 'saved' ? 'green' : ws.saveStatus === 'saving' ? 'blue' : 'orange'
  const statusTagLabel =
    ws.saveStatus === 'saved'
      ? t('notesPhase3.statusSaved')
      : ws.saveStatus === 'saving'
        ? t('notesPhase3.statusSaving')
        : t('notesPhase3.statusUnsaved')

  const sharedEditorProps = {
    noteId: ws.selectedId,
    title: ws.title,
    content: ws.content,
    folderId: ws.effectiveFolderId,
    tagsText: ws.tagsText,
    isPinned: ws.isPinned,
    folders: ws.store.folders,
    onTitleChange: ws.setTitle,
    onContentChange: ws.setContent,
    onFolderChange: ws.setFolderId,
    onTagsTextChange: ws.setTagsText,
    onPinnedChange: ws.setIsPinned,
    onSave: ws.handleSave,
    onDelete: ws.selectedId ? () => { ws.deleteNote(ws.selectedId!); ws.handleNewNote() } : undefined,
    onDuplicate: ws.selectedId ? () => ws.handleDuplicateNote() : undefined,
    isFocusMode: ws.isFocusMode,
    onToggleFocusMode: () => ws.setIsFocusMode((prev) => !prev),
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.notes.title')}
        description={t('toolMeta.notes.desc')}
        extra={
          <div className="flex items-center gap-2">
            <Tag color={statusTagColor} style={{ alignSelf: 'center', marginInlineEnd: 0 }}>
              {statusTagLabel}
            </Tag>
            <Tag color={ws.syncMode === 'cloud' ? 'green' : 'default'} style={{ alignSelf: 'center', marginInlineEnd: 0 }}>
              {ws.syncMode === 'cloud' ? t('notes.cloudSynced') : t('notes.localStorage')}
            </Tag>
          </div>
        }
      />

      <Row gutter={[16, 16]}>
        {!ws.isFocusMode && (
          <Col xs={24} lg={6}>
            <div className="flex flex-col gap-4">
              <NoteFolderSidebar
                folders={ws.store.folders}
                notes={ws.store.notes}
                activeFilter={ws.activeFilter}
                onSelectFilter={ws.setActiveFilter}
                onCreateFolder={ws.createFolder}
                onRenameFolder={ws.renameFolder}
                onDeleteFolder={ws.deleteFolder}
              />
              <NoteListPanel
                notes={ws.filteredNotes}
                selectedNoteId={ws.selectedId ?? null}
                search={ws.search}
                onSearchChange={ws.setSearch}
                onSelectNote={ws.loadNote}
                onNewNote={ws.handleNewNote}
                onNewFromTemplate={ws.handleNewFromTemplate}
                onDuplicateNote={ws.handleDuplicateNote}
              />
            </div>
          </Col>
        )}

        <Col xs={24} lg={ws.isFocusMode ? 24 : 18}>
          {ws.noteType === 'sheet' ? (
            <Suspense fallback={<div className="flex justify-center py-12"><Spin /></div>}>
              <LazySheetEditorPanel {...sharedEditorProps} />
            </Suspense>
          ) : ws.noteType === 'document' ? (
            <Suspense fallback={<div className="flex justify-center py-12"><Spin /></div>}>
              <LazyDocumentEditorPanel {...sharedEditorProps} />
            </Suspense>
          ) : (
            <NoteEditorPanel {...sharedEditorProps} />
          )}
        </Col>
      </Row>
    </div>
  )
}
