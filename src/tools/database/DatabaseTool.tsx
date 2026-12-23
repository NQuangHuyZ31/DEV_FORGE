import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Col, Row, Select, Space, Tag } from 'antd'
import { DatabaseOutlined, SettingOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { ConnectionsPanel } from './components/ConnectionsPanel'
import { QueryEditorPanel } from './components/QueryEditorPanel'
import { QueryResultTable } from './components/QueryResultTable'
import { SchemaSidebar } from './components/SchemaSidebar'
import { useDatabase } from './hooks/useDatabase'

export const DatabaseTool: React.FC = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const db = useDatabase()

  const activeView = pathname === '/database/connections' ? 'connections' : 'workbench'

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.database.title')}
        description={t('toolMeta.database.desc')}
        extra={
          <Space wrap>
            <Tag color="blue" icon={<DatabaseOutlined />} style={{ marginInlineEnd: 0 }}>
              {t(`submenus.database.${activeView}`)}
            </Tag>
            <Button
              size="small"
              icon={<SettingOutlined />}
              onClick={() => void navigate(activeView === 'connections' ? '/database' : '/database/connections')}
            >
              {activeView === 'connections' ? t('dbStudio.openWorkbench') : t('dbStudio.manageConnections')}
            </Button>
          </Space>
        }
      />

      {activeView === 'connections' ? (
        <ConnectionsPanel connections={db.connections} loading={db.loadingConns} onRefresh={db.refreshConnections} />
      ) : (
        <Space orientation="vertical" size="middle" className="w-full mt-3">
          {db.connections.length === 0 ? (
            <Alert
              type="warning"
              showIcon
              title={t('dbStudio.noConnTitle')}
              description={t('dbStudio.noConnDesc')}
              action={<Button type="primary" size="small" onClick={() => void navigate('/database/connections')}>{t('dbStudio.addConnBtn')}</Button>}
            />
          ) : (
            <Select
              value={db.selectedId ?? undefined}
              onChange={db.setSelectedId}
              className="w-full sm:w-80"
              placeholder={t('dbStudio.selectConnFirst')}
              options={db.connections.map((c) => ({ value: c.id, label: `${c.name} (${c.driver.toUpperCase()} · ${c.database_name})` }))}
            />
          )}

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={7}>
              <SchemaSidebar
                tables={db.tables}
                selectedTable={db.selectedTable}
                columns={db.columns}
                loading={db.loadingSchema}
                onRefresh={() => { if (db.selectedId) void db.loadTables(db.selectedId) }}
                onSelectTable={(name) => void db.selectTable(name)}
                onQuickSelect={(tbl) => {
                  const q = `SELECT * FROM ${tbl} LIMIT 50;`
                  db.setSql(q)
                  void db.runQuery(q)
                }}
                onQuickCount={(tbl) => {
                  const q = `SELECT COUNT(*) AS total FROM ${tbl};`
                  db.setSql(q)
                  void db.runQuery(q)
                }}
                onInsertColumn={(col) => db.setSql((prev) => (prev.trim() ? `${prev.trimEnd()} ${col}` : col))}
              />
            </Col>
            <Col xs={24} lg={17}>
              <Space orientation="vertical" size="middle" className="w-full">
                <QueryEditorPanel
                  sql={db.sql}
                  driver={db.activeDriver}
                  allowWrite={db.allowWrite}
                  running={db.running}
                  error={db.queryError}
                  disabled={!db.selectedId}
                  history={db.history}
                  onSqlChange={db.setSql}
                  onAllowWriteChange={db.setAllowWrite}
                  onRun={() => void db.runQuery()}
                  onClearHistory={db.clearHistory}
                />
                <QueryResultTable result={db.result} tableName={db.selectedTable} loading={db.running} />
              </Space>
            </Col>
          </Row>
        </Space>
      )}
    </div>
  )
}
