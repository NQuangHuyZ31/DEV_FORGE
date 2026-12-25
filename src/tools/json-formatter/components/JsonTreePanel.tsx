import React, { useMemo, useState } from 'react'
import { Empty, Input, Space, Tag, Tree, Typography, theme } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { buildJsonTree, collectExpandableKeys, filterJsonTree, type JsonTreeNode } from '../utils/jsonTree'

const { Search } = Input
const { Text } = Typography

export interface JsonTreePanelProps {
  jsonText: string
}

export const JsonTreePanel: React.FC<JsonTreePanelProps> = ({ jsonText }) => {
  const { token } = theme.useToken()
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPath, setSelectedPath] = useState<string>('$')
  const [manualExpandedKeys, setManualExpandedKeys] = useState<string[] | null>(null)

  const built = useMemo(() => buildJsonTree(jsonText), [jsonText])

  const filteredResult = useMemo(
    () => filterJsonTree(built.tree, searchQuery),
    [built.tree, searchQuery],
  )

  const defaultExpanded = useMemo(
    () => collectExpandableKeys(built.tree, 2),
    [built.tree],
  )

  const expandedKeys = searchQuery.trim()
    ? filteredResult.expandedKeys
    : (manualExpandedKeys ?? defaultExpanded)

  if (!jsonText.trim()) {
    return <Empty description={t('jf.treeEmpty')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }

  if (built.error) {
    return <Empty description={t('jf.treeFix')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="small">
      <Search
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={t('jf.treeSearch')}
        allowClear
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '6px 10px',
          borderRadius: token.borderRadiusSM,
          backgroundColor: token.colorFillTertiary,
          border: `1px solid ${token.colorBorderSecondary}`,
          overflowX: 'auto',
        }}
      >
        <Space size="small" style={{ minWidth: 0 }}>
          <Tag color="blue" style={{ marginInlineEnd: 0 }}>{t('jf.path')}</Tag>
          <Text code ellipsis={{ tooltip: selectedPath }}>{selectedPath}</Text>
        </Space>
        <CopyButton text={selectedPath} size="small" label={t('jf.copyPath')} />
      </div>

      <div
        style={{
          maxHeight: 330,
          overflow: 'auto',
          padding: 8,
          borderRadius: token.borderRadiusSM,
          border: `1px solid ${token.colorBorderSecondary}`,
          backgroundColor: token.colorBgContainer,
        }}
      >
        {filteredResult.filtered.length === 0 ? (
          <Empty description="No matching nodes" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <Tree
            showLine
            blockNode
            treeData={filteredResult.filtered}
            expandedKeys={expandedKeys}
            onExpand={(keys) => setManualExpandedKeys(keys.map(String))}
            onSelect={(_keys, info) => {
              const node = info.node as unknown as JsonTreeNode
              if (node?.path) setSelectedPath(node.path)
            }}
          />
        )}
      </div>
    </Space>
  )
}
