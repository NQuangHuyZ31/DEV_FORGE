import Papa from 'papaparse'
import { downloadBlob } from '@/core/utils/file'
import type { SheetCellStyle, SheetMergeRange, SheetTabData, WorkbookData } from '../types/notes'
import { evaluateCellValue } from './formulaParser'
import {
  MAX_COL_WIDTH,
  MIN_COL_WIDTH,
  computeAutoColWidths,
  createEmptySheet,
  createEmptyWorkbook,
  extractCellStyle,
  isLightHexColor,
  normalizeMatrix,
  parseMergeRange,
  parseWorkbook,
  readCellText,
  serializeWorkbook,
} from './excelHelpers'

export {
  MAX_COL_WIDTH,
  MIN_COL_WIDTH,
  computeAutoColWidths,
  createEmptySheet,
  createEmptyWorkbook,
  isLightHexColor,
  parseMergeRange,
  parseWorkbook,
  serializeWorkbook,
}

export async function importExcelFile(file: File): Promise<WorkbookData> {
  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = await file.text()
    const parsed = Papa.parse<string[]>(text, { skipEmptyLines: false })
    const rows = normalizeMatrix((parsed.data ?? []).map((r) => r.map((c) => String(c ?? ''))))
    const sheet: SheetTabData = {
      id: `sh-${Date.now()}`,
      name: (file.name.replace(/\.[^.]+$/, '') || 'CSV Import').slice(0, 31),
      rows,
      colWidths: computeAutoColWidths(rows),
      freezeHeader: true,
      wrapText: false,
    }
    return { activeSheetId: sheet.id, sheets: [sheet] }
  }

  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())

  const sheets: SheetTabData[] = []
  workbook.eachSheet((ws, idx) => {
    const rawRows: string[][] = []
    const styles: Record<string, SheetCellStyle> = {}
    const merges: SheetMergeRange[] = []
    const wsModel = ws.model as { merges?: string[] }
    if (Array.isArray(wsModel.merges)) {
      for (const m of wsModel.merges) {
        const pm = parseMergeRange(m)
        if (pm && (pm.endRow > pm.startRow || pm.endCol > pm.startCol)) merges.push(pm)
      }
    }

    let maxCols = Math.max(ws.columnCount || 0, 1)
    ws.eachRow({ includeEmpty: true }, (row, rowNum) => {
      const cells: string[] = []
      const colCount = Math.max(row.cellCount, maxCols, 1)
      if (colCount > maxCols) maxCols = colCount
      for (let c = 1; c <= colCount; c++) {
        const cell = row.getCell(c)
        if (cell.isMerged && cell.master && cell.master.address !== cell.address) {
          cells.push('')
          continue
        }
        cells.push(readCellText(cell.value))
        const st = extractCellStyle(cell as Parameters<typeof extractCellStyle>[0])
        if (Object.keys(st).length > 0) styles[`${rowNum - 1}:${c - 1}`] = st
      }
      rawRows.push(cells)
    })

    const normalized = normalizeMatrix(rawRows)
    const excelWidths = Array.from({ length: maxCols }, (_, i) => ws.getColumn(i + 1).width)
    sheets.push({
      id: `sh-${Date.now()}-${idx}`,
      name: ws.name || `Sheet ${idx}`,
      rows: normalized,
      colWidths: computeAutoColWidths(normalized, excelWidths),
      freezeHeader: !merges.some((m) => m.startRow === 0),
      wrapText: true,
      merges: merges.length > 0 ? merges : undefined,
      styles: Object.keys(styles).length > 0 ? styles : undefined,
    })
  })

  return sheets.length === 0 ? createEmptyWorkbook() : { activeSheetId: sheets[0].id, sheets }
}

export async function exportWorkbookToXlsx(wb: WorkbookData, filename: string): Promise<void> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()

  for (const sheet of wb.sheets) {
    const ws = workbook.addWorksheet(sheet.name.slice(0, 31) || 'Sheet')
    sheet.rows.forEach((row, rIdx) => {
      const values = row.map((raw) => {
        if (raw.startsWith('=')) {
          const evaluated = evaluateCellValue(raw, sheet.rows)
          const num = Number(evaluated)
          return { formula: raw.slice(1), result: Number.isFinite(num) ? num : evaluated }
        }
        const num = raw.trim() !== '' ? Number(raw) : NaN
        return Number.isFinite(num) ? num : raw
      })
      const added = ws.addRow(values)
      if (rIdx === 0 && sheet.freezeHeader) added.font = { bold: true }
    })
    sheet.colWidths?.forEach((px, cIdx) => {
      ws.getColumn(cIdx + 1).width = Math.max(8, Math.round((px - 16) / 7.5))
    })
    sheet.merges?.forEach((m) => ws.mergeCells(m.startRow + 1, m.startCol + 1, m.endRow + 1, m.endCol + 1))
    if (sheet.styles) {
      for (const [key, st] of Object.entries(sheet.styles)) {
        const [rStr, cStr] = key.split(':')
        const cell = ws.getCell(Number(rStr) + 1, Number(cStr) + 1)
        if (st.bold || st.italic || st.color) {
          cell.font = { ...cell.font, bold: st.bold, italic: st.italic, color: st.color ? { argb: `FF${st.color.replace('#', '')}` } : undefined }
        }
        if (st.align) cell.alignment = { ...cell.alignment, horizontal: st.align }
        if (st.bgColor) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${st.bgColor.replace('#', '')}` } }
      }
    }
    if (sheet.freezeHeader) ws.views = [{ state: 'frozen', ySplit: 1 }]
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`, blob.type)
}

export function exportSheetToCsv(sheet: SheetTabData, filename: string): void {
  const evaluatedRows = sheet.rows.map((row) =>
    row.map((raw) => (raw.startsWith('=') ? evaluateCellValue(raw, sheet.rows) : raw)),
  )
  downloadBlob(Papa.unparse(evaluatedRows), filename.endsWith('.csv') ? filename : `${filename}.csv`, 'text/csv;charset=utf-8;')
}
