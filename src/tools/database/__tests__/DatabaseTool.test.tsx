// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { DatabaseTool } from '../DatabaseTool'
import { QueryResultTable } from '../components/QueryResultTable'
import { formatSqlText, toCsvSafe, toSqlInserts } from '../utils/sqlHelpers'

vi.mock('@/core/hooks/useAuth', () => ({
  useAuth: () => ({ user: null }),
}))

describe('DatabaseTool', () => {
  it('renders empty state and prompt to add connection on /database', () => {
    render(
      <MemoryRouter initialEntries={['/database']}>
        <DatabaseTool />
      </MemoryRouter>,
    )

    expect(screen.getByText('Database Studio')).toBeTruthy()
    expect(screen.getByText(/No database connections yet/i)).toBeTruthy()
  })

  it('renders query result columns, rows, and metadata in QueryResultTable', () => {
    render(
      <QueryResultTable
        loading={false}
        result={{
          columns: ['id', 'email'],
          rows: [{ id: 1, email: 'dev@devforge.app' }],
          row_count: 1,
          duration_ms: 12,
          truncated: false,
        }}
      />,
    )

    expect(screen.getByText('id')).toBeTruthy()
    expect(screen.getByText('email')).toBeTruthy()
    expect(screen.getByText('dev@devforge.app')).toBeTruthy()
    expect(screen.getByText('12 ms')).toBeTruthy()
  })

  it('formats SQL and exports safe CSV and SQL INSERT statements', () => {
    expect(formatSqlText('select id,name from users where id=1', 'mysql')).toContain('SELECT')
    const csv = toCsvSafe(['a', 'b'], [{ a: '=cmd()', b: "hi, \"you\"" }])
    expect(csv).toContain("'=cmd()")
    const sqlOut = toSqlInserts('users', ['id', 'name'], [{ id: 1, name: "O'Brien" }])
    expect(sqlOut).toBe("INSERT INTO users (id, name) VALUES (1, 'O''Brien');")
  })
})
