import React, { useMemo, useRef, useState } from 'react'
import { Button, Card, Input, Select, Space, Switch, Tag, Typography, message } from 'antd'
import {
  DeleteOutlined,
  DownloadOutlined,
  PlusOutlined,
  PushpinOutlined,
  SaveOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { NoteFolder, SheetTabData, WorkbookData } from '../types/notes'
import {
  createEmptySheet,
  exportSheetToCsv,
  exportWorkbookToXlsx,
  importExcelFile,
  parseWorkbook,
  serializeWorkbook,
} from '../utils/excelIo'
import { colIndexToLabel, evaluateCellValue } from '../utils/formulaParser'
import { SheetTabsBar } from './SheetTabsBar'

const { Text } = Typography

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
}

export const SheetEditorPanel: React.FC<SheetEditorPanelProps> = (props) => {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const workbook = useMemo(() => parseWorkbook(props.content), [props.content])
  const activeSheet = useMemo(
    () => workbook.sheets.find((s) => s.id === workbook.activeSheetId) ?? workbook.sheets[0],
    [workbook],
  )

  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 })
  const [searchTerm, setSearchTerm] = useState('')
  const [importing, setImporting] = useState(false)

  const commitWorkbook = (next: WorkbookData) => props.onContentChange(serializeWorkbook(next))
  const updateActiveSheet = (updater: (sheet: SheetTabData) => SheetTabData) => {
    commitWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
    })
  }

  const colCount = Math.max(1, ...activeSheet.rows.map((r) => r.length))
  const activeRaw = activeSheet.rows[activeCell.row]?.[activeCell.col] ?? ''
  const activeRef = `${colIndexToLabel(activeCell.col)}${activeCell.row + 1}`

  const setCellValue = (row: number, col: number, val: string) => {
    updateActiveSheet((sheet) => {
      const nextRows = sheet.rows.map((r, rIdx) => {
        if (rIdx !== row) return r
        const copy = [...r]
        while (copy.length <= col) copy.push('')
        copy[col] = val
        return copy
      })
      return { ...sheet, rows: nextRows }
    })
  }

  const addRow = () => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: [...sheet.rows, Array.from({ length: colCount }, () => '')],
    }))
  }

  const addCol = () => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: sheet.rows.map((r) => [...r, '']),
    }))
  }

  const sortByActiveCol = (asc: boolean) => {
    updateActiveSheet((sheet) => {
      const hasHeader = sheet.freezeHeader && sheet.rows.length > 1
      const header = hasHeader ? [sheet.rows[0]] : []
      const body = hasHeader ? sheet.rows.slice(1) : [...sheet.rows]
      body.sort((a, b) => {
        const va = evaluateCellValue(a[activeCell.col] ?? '', sheet.rows)
        const vb = evaluateCellValue(b[activeCell.col] ?? '', sheet.rows)
        const na = Number(va)
        const nb = Number(vb)
        const cmp = va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)
          ? na - nb
          : va.localeCompare(vb)
        return asc ? cmp : -cmp
      })
      return { ...sheet, rows: [...header, ...body] }
    })
  }

  const handleImportFile = async (file: File) => {
    setImporting(true)
    try {
      const imported = await importExcelFile(file)
      commitWorkbook(imported)
      if (!props.title || props.title === 'New Spreadsheet') {
        props.onTitleChange(file.name.replace(/\.[^.]+$/, ''))
      }
      setActiveCell({ row: 0, col: 0 })
      message.success(t('notesSheet.importSuccess', { count: imported.sheets.length }))
    } catch {
      message.error(t('notesSheet.importError'))
    } finally {
      setImporting(false)
    }
  }

  const q = searchTerm.trim().toLowerCase()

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
        <Space size="small" wrap>
          <Button size="small" type="primary" icon={<SaveOutlined />} onClick={props.onSave}>
            {t('common.save')}
          </Button>
          {props.onDelete && (
            <Button size="small" danger icon={<DeleteOutlined />} onClick={props.onDelete} />
          )}
        </Space>
      }
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Select size="small" value={props.folderId} onChange={props.onFolderChange} style={{ width: 150 }} options={props.folders.map((f) => ({ value: f.id, label: f.name }))} />
          <Input size="small" value={props.tagsText} onChange={(e) => props.onTagsTextChange(e.target.value)} placeholder={t('notesPanel.tagsPlaceholder')} className="w-40" />
          <Space size={4}><PushpinOutlined /><Switch size="small" checked={props.isPinned} onChange={props.onPinnedChange} /></Space>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border border-black/10 dark:border-white/10">
          <Space size="small" wrap>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleImportFile(file)
                e.target.value = ''
              }}
            />
            <Button size="small" icon={<UploadOutlined />} loading={importing} onClick={() => fileInputRef.current?.click()}>
              {t('notesSheet.importBtn')}
            </Button>
            <Button size="small" icon={<DownloadOutlined />} onClick={() => void exportWorkbookToXlsx(workbook, props.title || 'workbook')}>
              .xlsx
            </Button>
            <Button size="small" icon={<DownloadOutlined />} onClick={() => exportSheetToCsv(activeSheet, `${props.title || 'sheet'}-${activeSheet.name}`)}>
              .csv
            </Button>
            <Button size="small" icon={<PlusOutlined />} onClick={addRow}>{t('notesSheet.addRow')}</Button>
            <Button size="small" icon={<PlusOutlined />} onClick={addCol}>{t('notesSheet.addCol')}</Button>
            <Button size="small" icon={<SortAscendingOutlined />} onClick={() => sortByActiveCol(true)} />
            <Button size="small" icon={<SortDescendingOutlined />} onClick={() => sortByActiveCol(false)} />
          </Space>
          <Space size="small" wrap>
            <Input
              size="small"
              allowClear
              prefix={<SearchOutlined />}
              placeholder={t('notesSheet.searchSheet')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-36"
            />
            <Space size={4}>
              <Text className="text-xs">{t('notesSheet.freezeHeader')}</Text>
              <Switch
                size="small"
                checked={activeSheet.freezeHeader !== false}
                onChange={(v) => updateActiveSheet((s) => ({ ...s, freezeHeader: v }))}
              />
            </Space>
          </Space>
        </div>

        <Space.Compact className="w-full">
          <div className="px-2.5 flex items-center justify-center rounded-l border border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/5 text-xs font-mono font-semibold min-w-[52px]">
            {activeRef}
          </div>
          <Input
            size="small"
            value={activeRaw}
            onChange={(e) => setCellValue(activeCell.row, activeCell.col, e.target.value)}
            placeholder={t('notesSheet.formulaPlaceholder')}
            prefix={<span className="text-xs opacity-60 italic mr-1">fx</span>}
            className="monospace-editor"
          />
        </Space.Compact>

        <div className="overflow-auto max-h-[430px] rounded border border-black/15 dark:border-white/15">
          <table className="w-full border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky top-0 left-0 z-20 w-10 h-7 bg-slate-100 dark:bg-slate-800 border-b border-r border-black/15 dark:border-white/15 p-1 text-center opacity-80">
                  #
                </th>
                {Array.from({ length: colCount }).map((_, cIdx) => (
                  <th
                    key={cIdx}
                    className="sticky top-0 z-10 min-w-[110px] h-7 bg-slate-100 dark:bg-slate-800 border-b border-r border-black/15 dark:border-white/15 p-1 text-center font-mono"
                  >
                    {colIndexToLabel(cIdx)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeSheet.rows.map((row, rIdx) => {
                const isHeader = rIdx === 0 && activeSheet.freezeHeader !== false
                return (
                  <tr key={rIdx} className={isHeader ? 'font-semibold' : ''}>
                    <td
                      className={`sticky left-0 ${isHeader ? 'top-7 z-[6] bg-slate-200 dark:bg-slate-800' : 'z-[2] bg-slate-50 dark:bg-slate-900'} border-b border-r border-black/15 dark:border-white/15 text-center opacity-70 select-none`}
                    >
                      {rIdx + 1}
                    </td>
                    {Array.from({ length: colCount }).map((_, cIdx) => {
                      const raw = row[cIdx] ?? ''
                      const isActive = activeCell.row === rIdx && activeCell.col === cIdx
                      const display = isActive ? raw : evaluateCellValue(raw, activeSheet.rows)
                      const isMatch = q !== '' && display.toLowerCase().includes(q)
                      return (
                        <td
                          key={cIdx}
                          className={`border-b border-r border-black/10 dark:border-white/10 p-0 ${
                            isHeader ? 'sticky top-7 z-[5] bg-slate-100 dark:bg-slate-800' : 'bg-white dark:bg-slate-950'
                          } ${isMatch ? '!bg-amber-200 dark:!bg-amber-900/60' : ''} ${
                            isActive ? 'outline outline-2 outline-blue-500 -outline-offset-1' : ''
                          }`}
                        >
                          <input
                            type="text"
                            value={display}
                            title={raw !== display ? raw : undefined}
                            onFocus={() => setActiveCell({ row: rIdx, col: cIdx })}
                            onChange={(e) => setCellValue(rIdx, cIdx, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                setActiveCell({ row: Math.min(activeSheet.rows.length - 1, rIdx + 1), col: cIdx })
                              } else if (e.key === 'Tab') {
                                e.preventDefault()
                                const nextCol = e.shiftKey ? Math.max(0, cIdx - 1) : Math.min(colCount - 1, cIdx + 1)
                                setActiveCell({ row: rIdx, col: nextCol })
                              }
                            }}
                            className="w-full px-2 py-1 bg-transparent border-0 outline-none text-xs font-mono text-inherit"
                          />
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <SheetTabsBar
          sheets={workbook.sheets}
          activeSheetId={activeSheet.id}
          onSelect={(id) => commitWorkbook({ ...workbook, activeSheetId: id })}
          onAdd={() => {
            const added = createEmptySheet(`Sheet ${workbook.sheets.length + 1}`)
            commitWorkbook({ activeSheetId: added.id, sheets: [...workbook.sheets, added] })
          }}
          onRename={(id, name) =>
            commitWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === id ? { ...s, name } : s)),
            })
          }
          onDuplicate={(id) => {
            const src = workbook.sheets.find((s) => s.id === id)
            if (!src) return
            const copy: SheetTabData = {
              ...src,
              id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: `${src.name} Copy`.slice(0, 31),
              rows: src.rows.map((r) => [...r]),
            }
            commitWorkbook({ activeSheetId: copy.id, sheets: [...workbook.sheets, copy] })
          }}
          onDelete={(id) => {
            if (workbook.sheets.length <= 1) return
            const remaining = workbook.sheets.filter((s) => s.id !== id)
            const nextActive = workbook.activeSheetId === id ? remaining[0].id : workbook.activeSheetId
            commitWorkbook({ activeSheetId: nextActive, sheets: remaining })
          }}
        />
      </Space>
    </Card>
  )
}
