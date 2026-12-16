import React from 'react'
import { Input, Typography } from 'antd'
import { CopyButton } from '@/core/components/common/CopyButton'

const { Text } = Typography
const { TextArea } = Input

interface RegexReplaceTabProps {
  replacePattern: string
  onReplacePatternChange: (pattern: string) => void
  replacedOutput: string
}

export const RegexReplaceTab: React.FC<RegexReplaceTabProps> = ({
  replacePattern,
  onReplacePatternChange,
  replacedOutput,
}) => {
  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Text strong>Replacement Pattern:</Text>
        <div style={{ marginTop: 6 }}>
          <Input
            value={replacePattern}
            onChange={(e) => onReplacePatternChange(e.target.value)}
            placeholder="Enter replacement string, e.g. $1-$2 or [REPLACED]"
            style={{ fontFamily: 'monospace' }}
          />
        </div>
        <Text type="secondary" style={{ fontSize: 12, marginTop: 4, display: 'block' }}>
          Tip: Use <Text code>$1</Text>, <Text code>$2</Text> for capture groups, or <Text code>$&amp;</Text> for the entire match.
        </Text>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text strong>Replaced Output:</Text>
          <CopyButton text={replacedOutput || ''} size="small" />
        </div>
        <TextArea
          value={replacedOutput || ''}
          readOnly
          rows={11}
          className="monospace-editor"
        />
      </div>
    </div>
  )
}
