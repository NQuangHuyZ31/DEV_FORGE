import React from 'react'
import { Card, Col, Row, Space, Tag, Typography, theme } from 'antd'
import { useTranslation } from 'react-i18next'
import type { JsonDiffResult } from '../utils/jsonDiff'
import { JsonCodeEditor } from './JsonCodeEditor'

const { Text } = Typography
export type DiffLayout = 'inline' | 'side-by-side'

interface JsonDiffResultCardProps {
  diffResult: JsonDiffResult
  layout: DiffLayout
}

export const JsonDiffResultCard: React.FC<JsonDiffResultCardProps> = ({ diffResult, layout }) => {
  const { token } = theme.useToken()
  const { t } = useTranslation()

  return (
    <Card
      title={
        <Space wrap>
          <Text strong>{t('jf.structuralDiff')}</Text>
          <Tag color="success">{t('jf.addedLines', { count: diffResult.stats.addedLines })}</Tag>
          <Tag color="error">{t('jf.removedLines', { count: diffResult.stats.removedLines })}</Tag>
          {diffResult.stats.addedLines === 0 && diffResult.stats.removedLines === 0 && (
            <Tag color="blue">{t('jf.identical')}</Tag>
          )}
        </Space>
      }
      className="editor-card"
    >
      {layout === 'inline' ? (
        <pre
          style={{
            margin: 0,
            padding: 12,
            maxHeight: 320,
            overflow: 'auto',
            borderRadius: token.borderRadiusSM,
            border: `1px solid ${token.colorBorderSecondary}`,
            backgroundColor: token.colorBgContainer,
            fontFamily: token.fontFamilyCode,
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          {diffResult.changes.map((part, idx) => {
            const prefix = part.added ? '+ ' : part.removed ? '- ' : '  '
            const backgroundColor = part.added ? token.colorSuccessBg : part.removed ? token.colorErrorBg : 'transparent'
            const color = part.added ? token.colorSuccessText : part.removed ? token.colorErrorText : token.colorText
            return part.value.replace(/\n$/, '').split('\n').map((line, lineIdx) => (
              <div key={`${idx}-${lineIdx}`} style={{ backgroundColor, color, padding: '0 6px' }}>
                {prefix}{line}
              </div>
            ))
          })}
        </pre>
      ) : (
        <Row gutter={[12, 12]}>
          <Col xs={24} lg={12}>
            <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>{t('jf.originalNorm')}</Text>
            <JsonCodeEditor value={diffResult.leftFormatted} readOnly enableJsonLint={false} height="280px" />
          </Col>
          <Col xs={24} lg={12}>
            <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>{t('jf.modifiedNorm')}</Text>
            <JsonCodeEditor value={diffResult.rightFormatted} readOnly enableJsonLint={false} height="280px" />
          </Col>
        </Row>
      )}
    </Card>
  )
}
