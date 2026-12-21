import Papa from 'papaparse'
import { downloadBlob } from '@/core/utils/file'
import type { SheetTabData, WorkbookData } from '../types/notes'
import { evaluateCellValue } from './formulaParser'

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
    const sheet: SheetTabData = { id: `sh-${Date.now()}`, name: sheetName.slice(0, 31), rows, freezeHeader: true }
    return { activeSheetId: sheet.id, sheets: [sheet] }
  }

  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const buffer = await file.arrayBuffer()
  await workbook.xlsx.load(buffer)

  const sheets: SheetTabData[] = []
  workbook.eachSheet((ws, idx) => {
    const rawRows: string[][] = []
    ws.eachRow({ includeEmpty: true }, (row) => {
      const cells: string[] = []
      const colCount = Math.max(row.cellCount, 1)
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
      }
      rawRows.push(cells)
    })
    sheets.push({
      id: `sh-${Date.now()}-${idx}`,
      name: ws.name || `Sheet ${idx}`,
      rows: normalizeMatrix(rawRows),
      freezeHeader: true,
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
