import React from 'react'
import { Card, Input, Select, Space, Switch, Tag } from 'antd'
import { PushpinOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useSheetState } from '../hooks/useSheetState'
import type { NoteFolder } from '../types/notes'
import { exportSheetToCsv, exportWorkbookToXlsx } from '../utils/excelIo'
import { NoteActionButtons } from './NoteActionButtons'
import { SheetGridTable } from './SheetGridTable'
import { SheetTabsBar } from './SheetTabsBar'
import { SheetToolbar } from './SheetToolbar'

export interface SheetEditorPanelProps {
  noteId?: string
  title: string
  content: string
  folderId: string
  tagsText: string
  isPinned: boolean
  folders: NoteFolder[]
  onTitleChange: (val: string) => void
  onContentChange: (val: string) => void
  onFolderChange: (val: string) => void
  onTagsTextChange: (val: string) => void
  onPinnedChange: (val: boolean) => void
  onSave: () => void
  onDelete?: () => void
  onDuplicate?: () => void
  isFocusMode?: boolean
  onToggleFocusMode?: () => void
}

export const SheetEditorPanel: React.FC<SheetEditorPanelProps> = (props) => {
  const { t } = useTranslation()
  const st = useSheetState(props.content, props.title, props.onContentChange, props.onTitleChange)

  return (
    <Card
      size="small"
      title={
        <Space wrap>
          <Tag color="green" className="!m-0">{t('notesSheet.sheetBadge')}</Tag>
          <Input
            size="small"
            value={props.title}
            onChange={(e) => props.onTitleChange(e.target.value)}
            className="w-48 sm:w-64 font-semibold"
          />
        </Space>
      }
      extra={
        <NoteActionButtons
          noteId={props.noteId}
          isFocusMode={props.isFocusMode}
          onToggleFocusMode={props.onToggleFocusMode}
          onDuplicate={props.onDuplicate}
          onSave={props.onSave}
          onDelete={props.onDelete}
        />
      }
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Select size="small" value={props.folderId} onChange={props.onFolderChange} style={{ width: 150 }} options={props.folders.map((f) => ({ value: f.id, label: f.name }))} />
          <Input size="small" value={props.tagsText} onChange={(e) => props.onTagsTextChange(e.target.value)} placeholder={t('notesPanel.tagsPlaceholder')} className="w-40" />
          <Space size={4}><PushpinOutlined /><Switch size="small" checked={props.isPinned} onChange={props.onPinnedChange} /></Space>
        </div>

        <SheetToolbar
          importing={st.importing}
          searchTerm={st.searchTerm}
          wrapText={st.wrapText}
          freezeHeader={st.activeSheet.freezeHeader !== false}
          onImportFile={(file) => void st.handleImportFile(file)}
          onExportXlsx={() => void exportWorkbookToXlsx(st.workbook, props.title || 'workbook')}
          onExportCsv={() => exportSheetToCsv(st.activeSheet, `${props.title || 'sheet'}-${st.activeSheet.name}`)}
          onAddRow={st.addRow}
          onAddCol={st.addCol}
          onSortAsc={() => st.sortByActiveCol(true)}
          onSortDesc={() => st.sortByActiveCol(false)}
          onSearchChange={st.setSearchTerm}
          onToggleWrap={(v) => st.updateActiveSheet((s) => ({ ...s, wrapText: v }))}
          onToggleFreeze={(v) => st.updateActiveSheet((s) => ({ ...s, freezeHeader: v }))}
        />

        <Space.Compact className="w-full">
          <div className="px-2.5 flex items-center justify-center rounded-l border border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/5 text-xs font-mono font-semibold min-w-[52px]">
            {st.activeRef}
          </div>
          <Input
            size="small"
            value={st.activeRaw}
            onChange={(e) => st.setCellValue(st.activeCell.row, st.activeCell.col, e.target.value)}
            placeholder={t('notesSheet.formulaPlaceholder')}
            prefix={<span className="text-xs opacity-60 italic mr-1">fx</span>}
            className="monospace-editor"
          />
        </Space.Compact>

        <SheetGridTable
          sheet={st.activeSheet}
          colCount={st.colCount}
          colWidths={st.colWidths}
          mergeMap={st.mergeMap}
          coveredSet={st.coveredSet}
          activeCell={st.activeCell}
          searchQuery={st.searchTerm}
          wrapText={st.wrapText}
          onSelectCell={st.setActiveCell}
          onCellChange={st.setCellValue}
          onStartResize={st.startColumnResize}
        />

        <SheetTabsBar
          sheets={st.workbook.sheets}
          activeSheetId={st.activeSheet.id}
          {...st.tabHandlers}
        />
      </Space>
    </Card>
  )
}
