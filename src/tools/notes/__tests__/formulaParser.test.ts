import { describe, expect, it } from 'vitest'
import {
  colIndexToLabel,
  evaluateCellValue,
  labelToColIndex,
  parseCellRef,
} from '../utils/formulaParser'

describe('formulaParser', () => {
  it('converts column indices and labels accurately', () => {
    expect(colIndexToLabel(0)).toBe('A')
    expect(colIndexToLabel(25)).toBe('Z')
    expect(colIndexToLabel(26)).toBe('AA')
    expect(labelToColIndex('A')).toBe(0)
    expect(labelToColIndex('Z')).toBe(25)
    expect(labelToColIndex('AA')).toBe(26)
  })

  it('parses cell references including absolute $ markers', () => {
    expect(parseCellRef('B3')).toEqual({ row: 2, col: 1 })
    expect(parseCellRef('$C$10')).toEqual({ row: 9, col: 2 })
    expect(parseCellRef('invalid')).toBeNull()
  })

  it('evaluates SUM, AVERAGE, MIN, MAX, and COUNT over ranges', () => {
    const rows = [
      ['10', '20', '30'],
      ['40', 'text', ''],
      ['=SUM(A1:C1)', '=AVERAGE(A1:C1)', '=MIN(A1:A2)'],
      ['=MAX(A1:C1)', '=COUNT(A1:C2)', ''],
    ]

    expect(evaluateCellValue(rows[2][0], rows)).toBe('60')
    expect(evaluateCellValue(rows[2][1], rows)).toBe('20')
    expect(evaluateCellValue(rows[2][2], rows)).toBe('10')
    expect(evaluateCellValue(rows[3][0], rows)).toBe('30')
    expect(evaluateCellValue(rows[3][1], rows)).toBe('4')
  })

  it('evaluates arithmetic expressions with operator precedence', () => {
    const rows = [
      ['5', '3', '2'],
      ['=A1+B1*C1', '=(A1+B1)*C1', '=A1/C1'],
    ]

    expect(evaluateCellValue(rows[1][0], rows)).toBe('11')
    expect(evaluateCellValue(rows[1][1], rows)).toBe('16')
    expect(evaluateCellValue(rows[1][2], rows)).toBe('2.5')
  })

  it('guards against circular references and invalid expressions', () => {
    const cyclic = [['=B1', '=A1']]
    expect(evaluateCellValue(cyclic[0][0], cyclic, new Set(), '0:0')).toBe('#CYCLE!')

    const bad = [['=1+abc']]
    expect(evaluateCellValue(bad[0][0], bad)).toBe('#ERR!')
  })

  it('returns plain values unchanged', () => {
    const rows = [['hello', '42']]
    expect(evaluateCellValue('hello', rows)).toBe('hello')
    expect(evaluateCellValue('42', rows)).toBe('42')
  })
})
