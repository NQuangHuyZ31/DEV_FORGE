import Papa from 'papaparse'
import { downloadBlob } from '@/core/utils/file'
import type { SheetCellStyle, SheetMergeRange, SheetTabData, WorkbookData } from '../types/notes'
import { evaluateCellValue, parseCellRef } from './formulaParser'

export const MIN_COL_WIDTH = 72
export const MAX_COL_WIDTH = 380

function clampWidth(px: number): number {
  return Math.max(MIN_COL_WIDTH, Math.min(MAX_COL_WIDTH, Math.round(px)))
}

function argbToHex(argb?: string): string | undefined {
  if (!argb || typeof argb !== 'string') return undefined
  const clean = argb.trim().toUpperCase()
  if (clean.length === 8) {
    if (clean.startsWith('00')) return undefined
    return `#${clean.slice(2)}`
  }
  if (clean.length === 6) return `#${clean}`
  return undefined
}

export function isLightHexColor(hex: string): boolean {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 >= 150
}

export function parseMergeRange(rangeStr: string): SheetMergeRange | null {
  const parts = rangeStr.split(':')
  if (parts.length !== 2) return null
  const start = parseCellRef(parts[0])
  const end = parseCellRef(parts[1])
  if (!start || !end) return null
  return {
    startRow: Math.min(start.row, end.row),
    startCol: Math.min(start.col, end.col),
    endRow: Math.max(start.row, end.row),
    endCol: Math.max(start.col, end.col),
  }
}

export function computeAutoColWidths(rows: string[][], excelWidths?: Array<number | undefined>): number[] {
  const maxCols = Math.max(1, ...rows.map((r) => r.length), excelWidths?.length ?? 0)
  return Array.from({ length: maxCols }, (_, cIdx) => {
    const excelW = excelWidths?.[cIdx]
    if (typeof excelW === 'number' && Number.isFinite(excelW) && excelW > 0) {
      return clampWidth(excelW * 7.5 + 16)
    }
    let maxLen = 4
    for (let r = 0; r < Math.min(rows.length, 60); r++) {
      const len = (rows[r]?.[cIdx] ?? '').length
      if (len > maxLen) maxLen = len
    }
    return clampWidth(Math.max(104, maxLen * 7.8 + 20))
  })
}

export function createEmptySheet(name = 'Sheet 1', rowCount = 12, colCount = 6): SheetTabData {
  const rows = Array.from({ length: rowCount }, () => Array.from({ length: colCount }, () => ''))
  return {
    id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    rows,
    freezeHeader: true,
  }
}

export function createEmptyWorkbook(): WorkbookData {
  const first = createEmptySheet('Sheet 1')
  return { activeSheetId: first.id, sheets: [first] }
}

export function parseWorkbook(content: string): WorkbookData {
  if (!content) return createEmptyWorkbook()
  try {
    const parsed = JSON.parse(content) as Partial<WorkbookData>
    if (Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
      const sheets = parsed.sheets.map((s, idx) => ({
        id: s.id || `sh-${idx}`,
        name: s.name || `Sheet ${idx + 1}`,
        rows: Array.isArray(s.rows) && s.rows.length > 0 ? s.rows : [['']],
        freezeHeader: s.freezeHeader ?? true,
        wrapText: s.wrapText ?? false,
        colWidths: Array.isArray(s.colWidths) ? s.colWidths : undefined,
        merges: Array.isArray(s.merges) ? s.merges : undefined,
        styles: s.styles && typeof s.styles === 'object' ? s.styles : undefined,
      }))
      const activeSheetId = sheets.some((s) => s.id === parsed.activeSheetId) ? (parsed.activeSheetId as string) : sheets[0].id
      return { activeSheetId, sheets }
    }
  } catch {
    // Fallback to empty workbook
  }
  return createEmptyWorkbook()
}

export function serializeWorkbook(wb: WorkbookData): string {
  return JSON.stringify(wb)
}

function normalizeMatrix(rawRows: string[][]): string[][] {
  if (rawRows.length === 0) return [['']]
  const maxCols = Math.max(1, ...rawRows.map((r) => r.length))
  return rawRows.map((r) => {
    const padded = [...r]
    while (padded.length < maxCols) padded.push('')
    return padded
  })
}

export async function importExcelFile(file: File): Promise<WorkbookData> {
  const ext = file.name.toLowerCase()
  if (ext.endsWith('.csv')) {
    const text = await file.text()
    const parsed = Papa.parse<string[]>(text, { skipEmptyLines: false })
    const rows = normalizeMatrix((parsed.data ?? []).map((r) => r.map((c) => String(c ?? ''))))
    const sheetName = file.name.replace(/\.[^.]+$/, '') || 'CSV Import'
    const sheet: SheetTabData = {
      id: `sh-${Date.now()}`,
      name: sheetName.slice(0, 31),
      rows,
      colWidths: computeAutoColWidths(rows),
      freezeHeader: true,
      wrapText: false,
    }
    return { activeSheetId: sheet.id, sheets: [sheet] }
  }

  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const buffer = await file.arrayBuffer()
  await workbook.xlsx.load(buffer)

  const sheets: SheetTabData[] = []
  workbook.eachSheet((ws, idx) => {
    const rawRows: string[][] = []
    const styles: Record<string, SheetCellStyle> = {}
    const merges: SheetMergeRange[] = []
    const wsModel = ws.model as { merges?: string[] }
    if (Array.isArray(wsModel.merges)) {
      for (const m of wsModel.merges) {
        const parsedMerge = parseMergeRange(m)
        if (parsedMerge && (parsedMerge.endRow > parsedMerge.startRow || parsedMerge.endCol > parsedMerge.startCol)) {
          merges.push(parsedMerge)
        }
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
        const val = cell.value
        if (val && typeof val === 'object' && 'formula' in val && val.formula) {
          const evalCheck = evaluateCellValue(`=${val.formula}`, [])
          const hasUnsupported = !/^(SUM|AVERAGE|AVG|MIN|MAX|COUNT|\$?[A-Za-z]+\$?\d+|[0-9+\-*/().,:\s])+$/i.test(val.formula.trim())
          if (hasUnsupported && 'result' in val && val.result !== undefined && val.result !== null) {
            cells.push(val.result instanceof Date ? val.result.toISOString().slice(0, 10) : String(val.result))
          } else if (evalCheck === '#ERR!' && 'result' in val && val.result !== undefined && val.result !== null) {
            cells.push(val.result instanceof Date ? val.result.toISOString().slice(0, 10) : String(val.result))
          } else {
            cells.push(`=${val.formula}`)
          }
        } else if (val && typeof val === 'object' && 'richText' in val && Array.isArray(val.richText)) {
          cells.push(val.richText.map((rt) => rt.text).join(''))
        } else if (val && typeof val === 'object' && 'text' in val && typeof val.text === 'string') {
          cells.push(val.text)
        } else if (val instanceof Date) {
          cells.push(val.toISOString().slice(0, 10))
        } else {
          cells.push(val === null || val === undefined ? '' : String(val))
        }

        // Extract sparse basic style
        const style: SheetCellStyle = {}
        if (cell.font?.bold) style.bold = true
        if (cell.font?.italic) style.italic = true
        const fontHex = argbToHex(cell.font?.color?.argb)
        if (fontHex && fontHex !== '#000000') style.color = fontHex
        const hAlign = cell.alignment?.horizontal
        if (hAlign === 'left' || hAlign === 'center' || hAlign === 'right') style.align = hAlign
        if (cell.fill?.type === 'pattern' && cell.fill.pattern === 'solid') {
          const bgHex = argbToHex(cell.fill.fgColor?.argb)
          if (bgHex && bgHex !== '#FFFFFF') style.bgColor = bgHex
        }
        if (Object.keys(style).length > 0) {
          styles[`${rowNum - 1}:${c - 1}`] = style
        }
      }
      rawRows.push(cells)
    })

    const normalized = normalizeMatrix(rawRows)
    const excelWidths = Array.from({ length: maxCols }, (_, i) => ws.getColumn(i + 1).width)
    const hasTopMerge = merges.some((m) => m.startRow === 0)

    sheets.push({
      id: `sh-${Date.now()}-${idx}`,
      name: ws.name || `Sheet ${idx}`,
      rows: normalized,
      colWidths: computeAutoColWidths(normalized, excelWidths),
      freezeHeader: !hasTopMerge,
      wrapText: true,
      merges: merges.length > 0 ? merges : undefined,
      styles: Object.keys(styles).length > 0 ? styles : undefined,
    })
  })

  if (sheets.length === 0) return createEmptyWorkbook()
  return { activeSheetId: sheets[0].id, sheets }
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
      if (rIdx === 0 && sheet.freezeHeader) {
        added.font = { bold: true }
      }
    })
    if (sheet.colWidths) {
      sheet.colWidths.forEach((px, cIdx) => {
        ws.getColumn(cIdx + 1).width = Math.max(8, Math.round((px - 16) / 7.5))
      })
    }
    if (sheet.merges) {
      for (const m of sheet.merges) {
        ws.mergeCells(m.startRow + 1, m.startCol + 1, m.endRow + 1, m.endCol + 1)
      }
    }
    if (sheet.styles) {
      for (const [key, st] of Object.entries(sheet.styles)) {
        const [rStr, cStr] = key.split(':')
        const cell = ws.getCell(Number(rStr) + 1, Number(cStr) + 1)
        if (st.bold || st.italic || st.color) {
          cell.font = {
            ...cell.font,
            bold: st.bold,
            italic: st.italic,
            color: st.color ? { argb: `FF${st.color.replace('#', '')}` } : undefined,
          }
        }
        if (st.align) {
          cell.alignment = { ...cell.alignment, horizontal: st.align }
        }
        if (st.bgColor) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: `FF${st.bgColor.replace('#', '')}` },
          }
        }
      }
    }
    if (sheet.freezeHeader) {
      ws.views = [{ state: 'frozen', ySplit: 1 }]
    }
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`, blob.type)
}

export function exportSheetToCsv(sheet: SheetTabData, filename: string): void {
  const evaluatedRows = sheet.rows.map((row) =>
    row.map((raw) => (raw.startsWith('=') ? evaluateCellValue(raw, sheet.rows) : raw)),
  )
  const csv = Papa.unparse(evaluatedRows)
  downloadBlob(csv, filename.endsWith('.csv') ? filename : `${filename}.csv`, 'text/csv;charset=utf-8;')
}
