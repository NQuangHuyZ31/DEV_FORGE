import React from 'react'
import { Button, Input, Popconfirm, Select, Space, Tag } from 'antd'
import { DeleteOutlined, SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

export interface DeploymentFilterBarProps {
  targetFilter: string
  statusFilter: string
  search: string
  targets: string[]
  statuses: string[]
  filteredCount: number
  totalCount?: number
  selectedCount: number
  deleting: boolean
  onTargetChange: (val: string) => void
  onStatusChange: (val: string) => void
  onSearchChange: (val: string) => void
  onSelectAllFiltered: () => void
  onClearSelection: () => void
  onDeleteSelected: () => void
}

export const DeploymentFilterBar: React.FC<DeploymentFilterBarProps> = ({
  targetFilter,
  statusFilter,
  search,
  targets,
  statuses,
  filteredCount,
  totalCount,
  selectedCount,
  deleting,
  onTargetChange,
  onStatusChange,
  onSearchChange,
  onSelectAllFiltered,
  onClearSelection,
  onDeleteSelected,
}) => {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-2 mb-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space wrap size="small">
          <Select
            size="small"
            value={targetFilter}
            onChange={onTargetChange}
            style={{ minWidth: 140 }}
            aria-label={t('deployHub.filterTarget')}
            options={[
              { value: 'all', label: t('deployHub.allTargets') },
              ...targets.map((tg) => ({ value: tg, label: tg.charAt(0).toUpperCase() + tg.slice(1) })),
            ]}
          />
          <Select
            size="small"
            value={statusFilter}
            onChange={onStatusChange}
            style={{ minWidth: 140 }}
            aria-label={t('deployHub.filterStatus')}
            options={[
              { value: 'all', label: t('deployHub.allStatuses') },
              ...statuses.map((st) => ({ value: st, label: st.toUpperCase() })),
            ]}
          />
          <Input
            size="small"
            allowClear
            prefix={<SearchOutlined />}
            placeholder={t('deployHub.searchDeployments')}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-48 sm:w-56"
          />
          {totalCount !== undefined && filteredCount !== totalCount && (
            <Tag className="!m-0">{filteredCount} / {totalCount}</Tag>
          )}
        </Space>

        <Space wrap size="small">
          {filteredCount > 0 && selectedCount < filteredCount && (
            <Button size="small" onClick={onSelectAllFiltered}>
              {t('deployHub.selectAllFiltered', { count: Math.min(filteredCount, 20) })}
            </Button>
          )}
          {selectedCount > 0 && (
            <>
              <Tag color="blue" className="!m-0">{t('deployHub.selectedCount', { count: selectedCount })}</Tag>
              <Button size="small" onClick={onClearSelection}>{t('deployHub.clearSelection')}</Button>
              <Popconfirm
                title={t('deployHub.deleteSelectedConfirm', { count: selectedCount })}
                onConfirm={onDeleteSelected}
              >
                <Button size="small" danger type="primary" icon={<DeleteOutlined />} loading={deleting}>
                  {t('deployHub.deleteSelectedBtn', { count: selectedCount })}
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      </div>
    </div>
  )
}
