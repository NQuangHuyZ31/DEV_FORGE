import type { SheetCellStyle, SheetMergeRange, SheetTabData, WorkbookData } from '../types/notes'
import { evaluateCellValue, parseCellRef } from './formulaParser'

export const MIN_COL_WIDTH = 72
export const MAX_COL_WIDTH = 380

export function clampWidth(px: number): number {
  return Math.max(MIN_COL_WIDTH, Math.min(MAX_COL_WIDTH, Math.round(px)))
}

export function argbToHex(argb?: string): string | undefined {
  if (!argb || typeof argb !== 'string') return undefined
  const clean = argb.trim().toUpperCase()
  if (clean.length === 8) return clean.startsWith('00') ? undefined : `#${clean.slice(2)}`
  return clean.length === 6 ? `#${clean}` : undefined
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

export function normalizeMatrix(rawRows: string[][]): string[][] {
  if (rawRows.length === 0) return [['']]
  const maxCols = Math.max(1, ...rawRows.map((r) => r.length))
  return rawRows.map((r) => {
    const padded = [...r]
    while (padded.length < maxCols) padded.push('')
    return padded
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

export function readCellText(val: unknown): string {
  if (val && typeof val === 'object' && 'formula' in val && val.formula) {
    const f = String(val.formula)
    const evalCheck = evaluateCellValue(`=${f}`, [])
    const hasUnsupported = !/^(SUM|AVERAGE|AVG|MIN|MAX|COUNT|\$?[A-Za-z]+\$?\d+|[0-9+\-*/().,:\s])+$/i.test(f.trim())
    const result = 'result' in val ? val.result : undefined
    if ((hasUnsupported || evalCheck === '#ERR!') && result !== undefined && result !== null) {
      return result instanceof Date ? result.toISOString().slice(0, 10) : String(result)
    }
    return `=${f}`
  }
  if (val && typeof val === 'object' && 'richText' in val && Array.isArray(val.richText)) {
    return val.richText.map((rt) => (rt as { text?: string }).text ?? '').join('')
  }
  if (val && typeof val === 'object' && 'text' in val && typeof val.text === 'string') return val.text
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return val === null || val === undefined ? '' : String(val)
}

export function extractCellStyle(cell: {
  font?: { bold?: boolean; italic?: boolean; color?: { argb?: string } }
  alignment?: { horizontal?: string }
  fill?: { type?: string; pattern?: string; fgColor?: { argb?: string } }
}): SheetCellStyle {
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
  return style
}
