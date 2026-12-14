import React from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Tag } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { UuidGeneratorPanel } from './components/UuidGeneratorPanel'
import { UuidInspectorPanel } from './components/UuidInspectorPanel'
import { UuidNamespacePanel } from './components/UuidNamespacePanel'
import { useUuidGenerator } from './hooks/useUuidGenerator'

const SECTION_LABELS: Record<string, string> = {
  '/uuid': 'ID Generator',
  '/uuid/inspect': 'Validator & Inspector',
  '/uuid/namespace': 'Namespace v3 / v5',
}

export const UuidTool: React.FC = () => {
  const ug = useUuidGenerator()
  const { pathname } = useLocation()
  const sectionLabel = SECTION_LABELS[pathname] ?? 'ID Generator'
  const isGenerator = pathname !== '/uuid/inspect' && pathname !== '/uuid/namespace'

  return (
    <div className="tool-container">
      <ToolHeader
        title="UUID & Modern ID Suite"
        description="Generate UUID v1/v4/v7, ULID, NanoID, inspect embedded timestamps, and derive deterministic v3/v5 UUIDs."
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{sectionLabel}</Tag>
            {isGenerator && (
              <>
                <CopyButton text={ug.allUuidsText} label="Copy All" type="primary" size="middle" />
                <Button icon={<ReloadOutlined />} onClick={() => ug.handleGenerate()}>Regenerate</Button>
              </>
            )}
          </>
        }
      />

      {pathname === '/uuid/inspect' ? (
        <UuidInspectorPanel />
      ) : pathname === '/uuid/namespace' ? (
        <UuidNamespacePanel />
      ) : (
        <UuidGeneratorPanel
          idType={ug.idType}
          count={ug.count}
          uppercase={ug.uppercase}
          hyphens={ug.hyphens}
          nanoLength={ug.nanoLength}
          uuids={ug.uuids}
          allUuidsText={ug.allUuidsText}
          onTypeChange={ug.handleTypeChange}
          onCountChange={ug.handleCountChange}
          onUppercaseChange={ug.handleUppercaseChange}
          onHyphensChange={ug.handleHyphensChange}
          onNanoLengthChange={ug.handleNanoLengthChange}
        />
      )}
    </div>
  )
}
