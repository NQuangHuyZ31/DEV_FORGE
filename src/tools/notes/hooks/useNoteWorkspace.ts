import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import type { NoteTemplateDef } from '../configs/noteTemplates'
import type { NoteItem, NoteType } from '../types/notes'
import { createEmptyWorkbook, serializeWorkbook } from '../utils/excelHelpers'
import { useNotes } from './useNotes'

export type SaveStatus = 'saved' | 'saving' | 'unsaved'

const AUTOSAVE_DELAY_MS = 2000

export function useNoteWorkspace() {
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
  const [isFocusMode, setIsFocusMode] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const skipDirtyRef = useRef(true)

  const effectiveFolderId = store.folders.some((f) => f.id === folderId)
    ? folderId
    : (store.folders[0]?.id ?? 'default')

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.notes.filter((n) => {
      const folderMatch =
        activeFilter === 'all' || (activeFilter === 'pinned' ? n.isPinned : n.folderId === activeFilter)
      const queryMatch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((tag) => tag.toLowerCase().includes(q))
      return folderMatch && queryMatch
    })
  }, [store.notes, activeFilter, search])

  const loadNote = useCallback((note: NoteItem) => {
    skipDirtyRef.current = true
    setSelectedId(note.id)
    setTitle(note.title)
    setNoteType(note.type ?? 'markdown')
    setContent(note.content)
    setFolderId(note.folderId)
    setTagsText(note.tags.join(', '))
    setIsPinned(note.isPinned)
    setSaveStatus('saved')
  }, [])

  const targetFolderForNew = () =>
    activeFilter !== 'all' && activeFilter !== 'pinned' ? activeFilter : (store.folders[0]?.id ?? 'default')

  const handleNewNote = (type: NoteType = 'markdown') => {
    skipDirtyRef.current = true
    setSelectedId(undefined)
    setNoteType(type)
    setTitle(type === 'sheet' ? 'New Spreadsheet' : type === 'document' ? 'New Document' : 'New Note')
    setContent(type === 'sheet' ? serializeWorkbook(createEmptyWorkbook()) : type === 'document' ? '<p></p>' : '')
    setFolderId(targetFolderForNew())
    setTagsText('')
    setIsPinned(false)
    setSaveStatus('unsaved')
  }

  const handleNewFromTemplate = (template: NoteTemplateDef) => {
    skipDirtyRef.current = true
    setSelectedId(undefined)
    setNoteType(template.type)
    setTitle(template.defaultTitle)
    setContent(template.buildContent())
    setFolderId(targetFolderForNew())
    setTagsText(template.defaultTags.join(', '))
    setIsPinned(false)
    setSaveStatus('unsaved')
  }

  const persistCurrentNote = useCallback((showToast: boolean) => {
    const tags = tagsText.split(',').map((tag) => tag.trim()).filter(Boolean)
    setSaveStatus('saving')
    saveNote({ id: selectedId, folderId: effectiveFolderId, title, type: noteType, content, tags, isPinned }, (saved) => {
      skipDirtyRef.current = true
      setSelectedId(saved.id)
      setSaveStatus('saved')
      if (showToast) message.success(t('notes.savedToast'))
    })
  }, [content, effectiveFolderId, isPinned, noteType, saveNote, selectedId, t, tagsText, title])

  const handleSave = useCallback(() => persistCurrentNote(true), [persistCurrentNote])

  const handleDuplicateNote = (source?: NoteItem) => {
    const suffix = t('notesPhase3.copySuffix')
    const base = source ?? {
      id: selectedId ?? '',
      folderId: effectiveFolderId,
      title,
      type: noteType,
      content,
      tags: tagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
      isPinned,
      updatedAt: '',
    }
    const targetFolder = store.folders.some((f) => f.id === base.folderId) ? base.folderId : (store.folders[0]?.id ?? 'default')
    saveNote(
      { folderId: targetFolder, title: `${base.title || 'Untitled'} (${suffix})`, type: base.type ?? 'markdown', content: base.content, tags: base.tags, isPinned: false },
      (saved) => { loadNote(saved); message.success(t('notesPhase3.duplicatedToast')) },
    )
  }

  useEffect(() => {
    if (skipDirtyRef.current) {
      skipDirtyRef.current = false
      return
    }
    setSaveStatus('unsaved')
    if (!selectedId) return
    const timer = window.setTimeout(() => persistCurrentNote(false), AUTOSAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [title, content, folderId, tagsText, isPinned, selectedId, persistCurrentNote])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSave])

  return {
    store, syncMode, createFolder, renameFolder, deleteFolder, deleteNote,
    activeFilter, setActiveFilter, search, setSearch, filteredNotes,
    selectedId, title, setTitle, noteType, content, setContent,
    effectiveFolderId, setFolderId, tagsText, setTagsText, isPinned, setIsPinned,
    isFocusMode, setIsFocusMode, saveStatus,
    loadNote, handleNewNote, handleNewFromTemplate, handleSave, handleDuplicateNote,
  }
}
