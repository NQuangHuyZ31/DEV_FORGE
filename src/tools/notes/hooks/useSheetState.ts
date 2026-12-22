import { useMemo, useState } from 'react'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import type { SheetTabData, WorkbookData } from '../types/notes'
import {
  MAX_COL_WIDTH,
  MIN_COL_WIDTH,
  computeAutoColWidths,
  createEmptySheet,
  parseWorkbook,
  serializeWorkbook,
} from '../utils/excelHelpers'
import { importExcelFile } from '../utils/excelIo'
import { colIndexToLabel, evaluateCellValue } from '../utils/formulaParser'

export function useSheetState(
  content: string,
  title: string,
  onContentChange: (val: string) => void,
  onTitleChange: (val: string) => void,
) {
  const { t } = useTranslation()
  const workbook = useMemo(() => parseWorkbook(content), [content])
  const activeSheet = useMemo(
    () => workbook.sheets.find((s) => s.id === workbook.activeSheetId) ?? workbook.sheets[0],
    [workbook],
  )

  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 })
  const [searchTerm, setSearchTerm] = useState('')
  const [importing, setImporting] = useState(false)

  const commitWorkbook = (next: WorkbookData) => onContentChange(serializeWorkbook(next))
  const updateActiveSheet = (updater: (sheet: SheetTabData) => SheetTabData) => {
    commitWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
    })
  }

  const colCount = Math.max(1, ...activeSheet.rows.map((r) => r.length))
  const colWidths = useMemo(() => {
    const base = activeSheet.colWidths && activeSheet.colWidths.length >= colCount
      ? activeSheet.colWidths.slice(0, colCount)
      : computeAutoColWidths(activeSheet.rows, activeSheet.colWidths?.map((w) => (w - 16) / 7.5))
    return Array.from({ length: colCount }, (_, i) => base[i] ?? 120)
  }, [activeSheet.colWidths, activeSheet.rows, colCount])

  const { mergeMap, coveredSet } = useMemo(() => {
    const map = new Map<string, { rowSpan: number; colSpan: number }>()
    const covered = new Set<string>()
    for (const m of activeSheet.merges ?? []) {
      const rSpan = m.endRow - m.startRow + 1
      const cSpan = m.endCol - m.startCol + 1
      if (rSpan <= 1 && cSpan <= 1) continue
      map.set(`${m.startRow}:${m.startCol}`, { rowSpan: rSpan, colSpan: cSpan })
      for (let r = m.startRow; r <= m.endRow; r++) {
        for (let c = m.startCol; c <= m.endCol; c++) if (r !== m.startRow || c !== m.startCol) covered.add(`${r}:${c}`)
      }
    }
    return { mergeMap: map, coveredSet: covered }
  }, [activeSheet.merges])

  const startColumnResize = (e: React.MouseEvent, cIdx: number) => {
    e.preventDefault(); e.stopPropagation()
    const startX = e.clientX; const startW = colWidths[cIdx]
    const onMove = (ev: MouseEvent) => {
      const updated = [...colWidths]
      updated[cIdx] = Math.max(MIN_COL_WIDTH, Math.min(MAX_COL_WIDTH, Math.round(startW + (ev.clientX - startX))))
      updateActiveSheet((sheet) => ({ ...sheet, colWidths: updated }))
    }
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp)
  }

  const setCellValue = (row: number, col: number, val: string) => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: sheet.rows.map((r, rIdx) => {
        if (rIdx !== row) return r
        const copy = [...r]
        while (copy.length <= col) copy.push('')
        copy[col] = val
        return copy
      }),
    }))
  }

  const addRow = () => updateActiveSheet((s) => ({ ...s, rows: [...s.rows, Array.from({ length: colCount }, () => '')] }))
  const addCol = () => updateActiveSheet((s) => ({ ...s, rows: s.rows.map((r) => [...r, '']) }))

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
        const cmp = va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb) ? na - nb : va.localeCompare(vb)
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
      if (!title || title === 'New Spreadsheet') onTitleChange(file.name.replace(/\.[^.]+$/, ''))
      setActiveCell({ row: 0, col: 0 })
      message.success(t('notesSheet.importSuccess', { count: imported.sheets.length }))
    } catch {
      message.error(t('notesSheet.importError'))
    } finally {
      setImporting(false)
    }
  }

  const tabHandlers = {
    onSelect: (id: string) => commitWorkbook({ ...workbook, activeSheetId: id }),
    onAdd: () => {
      const added = createEmptySheet(`Sheet ${workbook.sheets.length + 1}`)
      commitWorkbook({ activeSheetId: added.id, sheets: [...workbook.sheets, added] })
    },
    onRename: (id: string, name: string) => commitWorkbook({ ...workbook, sheets: workbook.sheets.map((s) => (s.id === id ? { ...s, name } : s)) }),
    onDuplicate: (id: string) => {
      const src = workbook.sheets.find((s) => s.id === id)
      if (!src) return
      const copy: SheetTabData = { ...src, id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: `${src.name} Copy`.slice(0, 31), rows: src.rows.map((r) => [...r]) }
      commitWorkbook({ activeSheetId: copy.id, sheets: [...workbook.sheets, copy] })
    },
    onDelete: (id: string) => {
      if (workbook.sheets.length <= 1) return
      const rest = workbook.sheets.filter((s) => s.id !== id)
      commitWorkbook({ activeSheetId: workbook.activeSheetId === id ? rest[0].id : workbook.activeSheetId, sheets: rest })
    },
  }

  return {
    workbook, activeSheet, activeCell, setActiveCell, searchTerm, setSearchTerm, importing,
    colCount, colWidths, mergeMap, coveredSet, activeRaw: activeSheet.rows[activeCell.row]?.[activeCell.col] ?? '',
    activeRef: `${colIndexToLabel(activeCell.col)}${activeCell.row + 1}`, wrapText: Boolean(activeSheet.wrapText),
    updateActiveSheet, startColumnResize, setCellValue, addRow, addCol, sortByActiveCol, handleImportFile, tabHandlers,
  }
}
