import React from 'react'
import type { SheetTabData } from '../types/notes'
import { isLightHexColor } from '../utils/excelHelpers'
import { colIndexToLabel, evaluateCellValue } from '../utils/formulaParser'

export interface SheetGridTableProps {
  sheet: SheetTabData
  colCount: number
  colWidths: number[]
  mergeMap: Map<string, { rowSpan: number; colSpan: number }>
  coveredSet: Set<string>
  activeCell: { row: number; col: number }
  searchQuery: string
  wrapText: boolean
  onSelectCell: (cell: { row: number; col: number }) => void
  onCellChange: (row: number, col: number, val: string) => void
  onStartResize: (e: React.MouseEvent, colIdx: number) => void
}

export const SheetGridTable: React.FC<SheetGridTableProps> = ({
  sheet,
  colCount,
  colWidths,
  mergeMap,
  coveredSet,
  activeCell,
  searchQuery,
  wrapText,
  onSelectCell,
  onCellChange,
  onStartResize,
}) => {
  const q = searchQuery.trim().toLowerCase()

  return (
    <div className="overflow-auto max-h-[480px] rounded border border-black/15 dark:border-white/15">
      <table className="table-fixed border-separate border-spacing-0 text-xs" style={{ width: 40 + colWidths.reduce((a, b) => a + b, 0) }}>
        <colgroup>
          <col style={{ width: 40 }} />
          {colWidths.map((w, cIdx) => (
            <col key={cIdx} style={{ width: w }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className="sticky top-0 left-0 z-20 w-10 h-7 bg-slate-100 dark:bg-slate-800 border-b border-r border-black/15 dark:border-white/15 p-1 text-center opacity-80">
              #
            </th>
            {Array.from({ length: colCount }).map((_, cIdx) => (
              <th
                key={cIdx}
                className="relative sticky top-0 z-10 h-7 bg-slate-100 dark:bg-slate-800 border-b border-r border-black/15 dark:border-white/15 p-1 text-center font-mono select-none"
              >
                {colIndexToLabel(cIdx)}
                <div
                  onMouseDown={(e) => onStartResize(e, cIdx)}
                  className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-blue-500/60"
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row, rIdx) => {
            const isHeader = rIdx === 0 && sheet.freezeHeader !== false
            return (
              <tr key={rIdx} className={isHeader ? 'font-semibold' : ''}>
                <td
                  className={`sticky left-0 ${isHeader ? 'top-7 z-[6] bg-slate-200 dark:bg-slate-800' : 'z-[2] bg-slate-50 dark:bg-slate-900'} border-b border-r border-black/15 dark:border-white/15 text-center opacity-70 select-none`}
                >
                  {rIdx + 1}
                </td>
                {Array.from({ length: colCount }).map((_, cIdx) => {
                  const coordKey = `${rIdx}:${cIdx}`
                  if (coveredSet.has(coordKey)) return null
                  const span = mergeMap.get(coordKey)
                  const raw = row[cIdx] ?? ''
                  const isActive = activeCell.row === rIdx && activeCell.col === cIdx
                  const display = isActive ? raw : evaluateCellValue(raw, sheet.rows)
                  const isMatch = q !== '' && display.toLowerCase().includes(q)
                  const cellStyle = sheet.styles?.[coordKey]
                  const inlineStyle: React.CSSProperties = {}
                  if (cellStyle?.bgColor) {
                    inlineStyle.backgroundColor = cellStyle.bgColor
                    if (!cellStyle.color && isLightHexColor(cellStyle.bgColor)) inlineStyle.color = '#111827'
                  }
                  if (cellStyle?.color) inlineStyle.color = cellStyle.color
                  if (cellStyle?.align) inlineStyle.textAlign = cellStyle.align
                  if (cellStyle?.bold) inlineStyle.fontWeight = 600
                  if (cellStyle?.italic) inlineStyle.fontStyle = 'italic'

                  return (
                    <td
                      key={cIdx}
                      rowSpan={span?.rowSpan}
                      colSpan={span?.colSpan}
                      style={inlineStyle}
                      className={`border-b border-r border-black/10 dark:border-white/10 p-0 align-middle ${
                        isHeader ? 'sticky top-7 z-[5] bg-slate-100 dark:bg-slate-800' : 'bg-white dark:bg-slate-950'
                      } ${isMatch ? '!bg-amber-200 dark:!bg-amber-900/60' : ''} ${
                        isActive ? 'outline outline-2 outline-blue-500 -outline-offset-1' : ''
                      }`}
                    >
                      {wrapText && !isActive ? (
                        <div
                          tabIndex={0}
                          title={raw !== display ? raw : undefined}
                          onFocus={() => onSelectCell({ row: rIdx, col: cIdx })}
                          onClick={() => onSelectCell({ row: rIdx, col: cIdx })}
                          className="w-full min-h-[26px] px-2 py-1 text-xs font-mono whitespace-pre-wrap break-words cursor-text"
                          style={{ textAlign: cellStyle?.align }}
                        >
                          {display || '\u00A0'}
                        </div>
                      ) : (
                        <input
                          type="text"
                          autoFocus={wrapText && isActive}
                          value={display}
                          title={raw !== display ? raw : undefined}
                          onFocus={() => onSelectCell({ row: rIdx, col: cIdx })}
                          onChange={(e) => onCellChange(rIdx, cIdx, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              onSelectCell({ row: Math.min(sheet.rows.length - 1, rIdx + 1), col: cIdx })
                            } else if (e.key === 'Tab') {
                              e.preventDefault()
                              onSelectCell({ row: rIdx, col: e.shiftKey ? Math.max(0, cIdx - 1) : Math.min(colCount - 1, cIdx + 1) })
                            }
                          }}
                          className="w-full px-2 py-1 bg-transparent border-0 outline-none text-xs font-mono text-inherit"
                          style={{ textAlign: cellStyle?.align }}
                        />
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
