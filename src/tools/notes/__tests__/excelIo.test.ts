import { describe, expect, it } from 'vitest'
import {
  MAX_COL_WIDTH,
  MIN_COL_WIDTH,
  computeAutoColWidths,
  isLightHexColor,
  parseMergeRange,
  parseWorkbook,
  serializeWorkbook,
} from '../utils/excelIo'

describe('excelIo helpers', () => {
  it('parses Excel merge ranges into 0-based coordinates', () => {
    expect(parseMergeRange('A1:E1')).toEqual({ startRow: 0, startCol: 0, endRow: 0, endCol: 4 })
    expect(parseMergeRange('C4:B2')).toEqual({ startRow: 1, startCol: 1, endRow: 3, endCol: 2 })
    expect(parseMergeRange('invalid')).toBeNull()
  })

  it('computes clamped auto column widths from Excel widths and cell lengths', () => {
    const widths = computeAutoColWidths(
      [['hi', 'a very long Vietnamese text string repeated many times for auto sizing checks in spreadsheet']],
      [2, undefined],
    )
    expect(widths[0]).toBe(MIN_COL_WIDTH)
    expect(widths[1]).toBe(MAX_COL_WIDTH)
  })

  it('detects light hex backgrounds for readable contrast', () => {
    expect(isLightHexColor('#FFFF00')).toBe(true)
    expect(isLightHexColor('#E5E7EB')).toBe(true)
    expect(isLightHexColor('#1E293B')).toBe(false)
  })

  it('preserves colWidths, wrapText, merges, and styles through serialize/parse', () => {
    const raw = serializeWorkbook({
      activeSheetId: 's1',
      sheets: [
        {
          id: 's1',
          name: 'Inventory',
          rows: [['Title', ''], ['A', '10']],
          freezeHeader: false,
          wrapText: true,
          colWidths: [200, 120],
          merges: [{ startRow: 0, startCol: 0, endRow: 0, endCol: 1 }],
          styles: { '0:0': { bold: true, align: 'center', bgColor: '#FEF08A' } },
        },
      ],
    })
    const parsed = parseWorkbook(raw)
    expect(parsed.sheets[0].colWidths).toEqual([200, 120])
    expect(parsed.sheets[0].wrapText).toBe(true)
    expect(parsed.sheets[0].freezeHeader).toBe(false)
    expect(parsed.sheets[0].merges).toEqual([{ startRow: 0, startCol: 0, endRow: 0, endCol: 1 }])
    expect(parsed.sheets[0].styles?.['0:0']).toEqual({ bold: true, align: 'center', bgColor: '#FEF08A' })
  })
})
