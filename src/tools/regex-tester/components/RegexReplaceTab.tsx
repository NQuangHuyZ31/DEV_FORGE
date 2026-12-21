import React from 'react'
import { Input, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Text strong>{t('regexTester.replaceLabel')}</Text>
        <div style={{ marginTop: 6 }}>
          <Input
            value={replacePattern}
            onChange={(e) => onReplacePatternChange(e.target.value)}
            placeholder={t('regexTester.replacePlaceholder')}
            style={{ fontFamily: 'monospace' }}
          />
        </div>
        <Text type="secondary" style={{ fontSize: 12, marginTop: 4, display: 'block' }}>
          {t('regexTester.replaceTipPrefix')} <Text code>$1</Text>, <Text code>$2</Text> {t('regexTester.replaceTipMiddle')} <Text code>$&amp;</Text> {t('regexTester.replaceTipSuffix')}
        </Text>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text strong>{t('regexTester.replacedOutput')}</Text>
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
